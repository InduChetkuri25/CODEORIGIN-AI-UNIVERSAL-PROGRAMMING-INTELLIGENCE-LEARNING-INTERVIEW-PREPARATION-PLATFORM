import express from 'express'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { connect, prune, root } from './db.mjs'
import { addAuth, limit, requireUser } from './auth.mjs'
import { createTutor, addRunners } from './providers.mjs'
import { addData } from './data.mjs'
import { addGithub } from './github.mjs'

function sameOrigin(req, res, next) {
  res.set('Cache-Control', 'no-store')
  if (req.method === 'GET' || req.method === 'HEAD') return next()
  const origin = req.get('origin')
  const site = req.get('sec-fetch-site')
  const allowed = ['https://' + req.get('host'), 'http://' + req.get('host'), req.app.locals.publicOrigin]
  if ((origin && !allowed.includes(origin)) || (site && !['same-origin', 'none'].includes(site))) {
    return res.status(403).json({ error: 'Use the app on its own origin.' })
  }
  if (!req.is('application/json')) {
    return res.status(415).json({ error: 'Use a JSON request body.' })
  }
  next()
}

export async function createApp(config = process.env) {
  const app = express()
  app.disable('x-powered-by')
  app.locals.publicOrigin = config.PUBLIC_ORIGIN && new URL(config.PUBLIC_ORIGIN).origin
  if (config.TRUST_PROXY_HOPS) app.set('trust proxy', Number(config.TRUST_PROXY_HOPS))
  app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff')
    res.set('Referrer-Policy', 'same-origin')
    next()
  })

  const db = await connect(config)
  await prune(db)
  const timer = setInterval(() => prune(db).catch(() => console.error('Database cleanup failed.')), 60 * 60 * 1000)
  timer.unref()
  const api = express.Router()
  app.get(['/healthz', '/api/healthz'], async (req, res) => {
    await db.one('SELECT 1')
    res.set('Cache-Control', 'no-store').json({ ok: true })
  })
  app.use('/api', api)
  api.use(sameOrigin, limit(240))
  api.use('/sync', express.json({ limit: '10mb' }))
  api.use('/tutor', express.json({ limit: '3mb' }))
  api.use(express.json({ limit: '512kb' }))
  api.use((req, res, next) => {
    if (!['GET', 'HEAD'].includes(req.method) && (!req.body || Array.isArray(req.body))) {
      return res.status(400).json({ error: 'Provide a JSON object.' })
    }
    next()
  })
  const tutor = createTutor(db, config)
  addAuth(api, db, config, tutor, id => github.revoke(id))
  const github = addGithub(api, config)
  api.post('/tutor', requireUser, limit(8), tutor.tutor)
  addRunners(api, config)
  addData(api, db)
  api.use((req, res) => res.status(404).json({ error: 'Unknown API route.' }))

  const dist = resolve(root, 'dist')
  app.use(express.static(dist, {
    setHeaders(res, filename) {
      if (/\/(?:sw\.js|index\.html|manifest\.webmanifest)$/.test(filename)) res.set('Cache-Control', 'no-cache')
      else if (filename.startsWith(dist + '/assets/')) res.set('Cache-Control', 'public, max-age=31536000, immutable')
    },
  }))
  app.get(/^[^.]*$/, (req, res) => {
    res.set('Cache-Control', 'no-cache').sendFile(resolve(dist, 'index.html'))
  })
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err)
    if (err.status === 413) return res.status(413).json({ error: 'Upload exceeds the size limit.' })
    if (err.status === 404) return res.status(404).json({ error: 'Missing file. Check the app build.' })
    if (err.status === 400 || err.code === '22P05' || err.code === '22021') {
      return res.status(400).json({ error: 'Invalid JSON data.' })
    }
    // Avoid logging queries, tokens, uploaded code, tutor prompts, or credential-bearing URLs.
    console.error('Request failed', err.code || err.name)
    res.status(500).json({ error: 'The server could not complete this request. Try again.' })
  })
  return {
    app,
    async close() {
      clearInterval(timer)
      github.close()
      await db.close()
    },
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { app, close } = await createApp()
  const port = Number(process.env.PORT || 3000)
  const server = app.listen(port, '0.0.0.0', error => {
    if (error) throw error
    console.log('CodeOrigin AI listening on port ' + port)
  })
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => server.close(close))
  }
}
