import { createHash, randomBytes } from 'node:crypto'
import { limit, requireUser } from './auth.mjs'

const returnTo = '/#/import'
const randomKey = () => randomBytes(32).toString('base64url')

// Only read one file or the repository README. Never fetch a user-controlled host.
export function contentUrl(link) {
  if (typeof link !== 'string' || link.length > 2048) return null
  const match = /^https:\/\/github\.com\/([\w-]+)\/([\w.-]+)(?:\/blob\/([\w.-]+)\/([^?#]+))?\/?$/.exec(link)
  if (!match || /^\.+$/.test(match[2])) return null
  const [, owner, repo, ref, name] = match
  const base = 'https://api.github.com/repos/' + owner + '/' + repo
  if (!ref) return base + '/readme'
  try {
    const segments = name.split('/').map(decodeURIComponent)
    if (segments.some(s => !s || /^\.+$/.test(s) || /[\\/\x00]/.test(s))) return null
    return base + '/contents/' + segments.map(encodeURIComponent).join('/') + '?ref=' + encodeURIComponent(ref)
  } catch {
    return null
  }
}

export function addGithub(api, config) {
  const clientId = config.GITHUB_APP_CLIENT_ID
  const secret = config.GITHUB_APP_CLIENT_SECRET
  const callback = config.PUBLIC_ORIGIN && new URL('/api/github/callback', config.PUBLIC_ORIGIN).href
  const configured = Boolean(clientId && secret && callback)
  const links = new Map()
  const pending = new Map()
  const prune = () => {
    for (const store of [links, pending]) {
      for (const [id, item] of store) if (item.expires <= Date.now()) store.delete(id)
    }
  }
  const timer = setInterval(prune, 60_000)
  timer.unref()
  api.use('/github', limit(30), (req, res, next) => {
    prune()
    next()
  })
  api.get('/github/status', (req, res) => {
    res.json({ configured, linked: links.has(req.sessionId) })
  })
  api.delete('/github/link', requireUser, (req, res) => {
    links.delete(req.sessionId)
    pending.delete(req.sessionId)
    res.json({ ok: true })
  })
  api.get('/github/start', requireUser, (req, res) => {
    if (!configured) return res.status(503).json({ error: 'GitHub App import is not configured.' })
    if (req.get('sec-fetch-site') === 'cross-site') return res.sendStatus(403)
    const state = randomKey()
    const verifier = randomKey()
    pending.set(req.sessionId, { state, verifier, expires: Date.now() + 5 * 60_000 })
    const params = new URLSearchParams({
      client_id: clientId, redirect_uri: callback, state, code_challenge_method: 'S256',
      code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    })
    res.redirect('https://github.com/login/oauth/authorize?' + params)
  })
  api.get('/github/callback', async (req, res) => {
    const flow = pending.get(req.sessionId)
    if (!configured || !flow || req.query.state !== flow.state || typeof req.query.code !== 'string') {
      return res.redirect(returnTo)
    }
    pending.delete(req.sessionId)
    try {
      const response = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10_000),
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: clientId, client_secret: secret, code: req.query.code,
          redirect_uri: callback, code_verifier: flow.verifier,
        }),
      })
      if (response.ok) {
        const result = await response.json()
        // Require a GitHub App user-to-server token, never a classic OAuth or PAT credential.
        if (typeof result.access_token === 'string' && result.access_token.startsWith('ghu_')) {
          links.set(req.sessionId, { token: result.access_token, expires: Date.now() + 30 * 60_000 })
        }
      }
    } catch {
      // The import screen shows the unlinked state, without leaking OAuth diagnostics.
    }
    res.redirect(returnTo)
  })
  api.post('/github/file', requireUser, async (req, res) => {
    const link = links.get(req.sessionId)
    if (!link) return res.status(401).json({ error: 'Connect your GitHub account to read this file.' })
    const url = contentUrl(req.body.url)
    if (!url) return res.status(400).json({ error: 'Use a GitHub repository or single file link.' })
    try {
      const response = await fetch(url, {
        redirect: 'error', signal: AbortSignal.timeout(10_000),
        headers: {
          Accept: 'application/vnd.github.raw+json',
          Authorization: 'Bearer ' + link.token,
          'User-Agent': 'CodeOrigin-Import',
        },
      })
      if (response.status === 401) links.delete(req.sessionId)
      if (!response.ok) return res.status(422).json({ error: 'Check the file path and GitHub App permissions.' })
      let length = 0
      const chunks = []
      for await (const chunk of response.body) {
        length += chunk.length
        if (length > 512 * 1024) return res.status(413).json({ error: 'Choose a text file smaller than 512 KiB.' })
        chunks.push(chunk)
      }
      const content = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks))
      if (content.includes('\0')) return res.status(422).json({ error: 'Binary files cannot be imported.' })
      res.json({ content })
    } catch {
      res.status(502).json({ error: 'Unable to read this file as UTF-8 text from GitHub.' })
    }
  })
  return {
    revoke(id) { links.delete(id); pending.delete(id) },
    close() { clearInterval(timer); links.clear(); pending.clear() },
  }
}
