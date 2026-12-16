import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { createApp } from '../apps/api/server.mjs'
import { connect } from '../apps/api/db.mjs'
import { createTutor } from '../apps/api/providers.mjs'
import { contentUrl } from '../apps/api/github.mjs'

async function start(t, server) {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise(resolve => server.close(resolve)))
  return 'http://127.0.0.1:' + server.address().port
}

async function apiFixture(t, config) {
  const { app, close } = await createApp(config)
  const base = await start(t, createServer(app))
  t.after(close)
  return async function request(path, { body, status = 200, method = body ? 'POST' : 'GET', cookie, headers } = {}) {
    const response = await fetch(base + '/api' + path, {
      method,
      headers: { 'content-type': 'application/json', cookie: cookie || '', ...headers },
      body: body && JSON.stringify(body),
      redirect: 'manual',
    })
    const data = await response.json()
    assert.equal(response.status, status, path + ' ' + (data.error || ''))
    const set = response.headers.get('set-cookie')
    if (set) assert.match(set, /HttpOnly/)
    return { data, cookie: set?.split(';')[0], headers: response.headers }
  }
}

const account = () => ({
  email: randomBytes(8).toString('hex') + '@example.org',
  password: randomBytes(15).toString('hex'),
})

test('Local API account, sync, privacy and content controls', async t => {
  const config = { DATA_DIR: 'memory://' }
  const request = await apiFixture(t, config)
  const credentials = account()
  const second = account()
  let cookie
  let other

  await t.test('Guest capabilities, CSRF checks, access control', async () => {
    assert.deepEqual((await request('/healthz')).data, { ok: true })
    assert.equal((await request('/auth/session')).data.user, null)
    assert.deepEqual((await request('/runtimes')).data.languages, [])
    await request('/auth/signup', { body: credentials, headers: { origin: 'https://other.invalid' }, status: 403 })
    await request('/auth/login', { body: credentials, headers: { 'content-type': 'text/plain' }, status: 415 })
    await request('/tutor', { body: { prompt: 'hello' }, status: 401 })
    await request('/sync', { status: 401 })
  })

  await t.test('Register, sign in, reject duplicates and revoke sessions', async () => {
    const signup = await request('/auth/signup', { body: credentials })
    config.ADMIN_USER_ID = signup.data.user.id
    cookie = signup.cookie
    assert.equal((await request('/auth/session', { cookie })).data.user.email, credentials.email)
    await request('/auth/signup', { body: credentials, status: 409 })
    await request('/auth/logout', { body: {}, cookie })
    await request('/sync', { cookie, status: 401 })
    await request('/auth/login', { body: { ...credentials, password: second.password }, status: 401 })
    cookie = (await request('/auth/login', { body: credentials })).cookie
    other = await request('/auth/signup', { body: second })
    await request('/admin', { cookie: other.cookie, status: 403 })
    await request('/tutor', { cookie, body: { prompt: 'example' }, status: 503 })
    await request('/run', { cookie, body: { code: '1', language: 'C' }, status: 400 })
    assert.deepEqual((await request('/github/status', { cookie })).data, { configured: false, linked: false })
  })

  await t.test('CAS conflicts, idempotency, concurrent writers and isolation', async () => {
    const body = { revision: 0, data: { lesson: 'తెలుగు', code: '1+2' } }
    const put = (payload, status) => request('/sync', { cookie, body: payload, method: 'PUT', status })
    assert.deepEqual((await put(body)).data, { revision: 1 })
    assert.deepEqual((await put(body)).data, { revision: 1 })
    const stale = await put({ revision: 0, data: {} }, 409)
    assert.deepEqual(stale.data.data, body.data)
    assert.equal(stale.data.revision, 1)
    const concurrent = await Promise.allSettled([
      put({ revision: 1, data: { source: 'one' } }),
      put({ revision: 1, data: { source: 'two' } }),
    ])
    const failed = concurrent.filter(result => result.status === 'rejected')
    assert.equal(failed.length, 1)
    assert.equal(failed[0].reason.actual, 409)
    assert.equal((await request('/sync', { cookie })).data.revision, 2)
    assert.deepEqual((await request('/sync', { cookie: other.cookie })).data, { revision: 0, data: null })
  })

  await t.test('Report, aggregate feedback, resolve, suspend and restore', async () => {
    const body = { problemId: 'p1', message: 'Check input bounds.' }
    await request('/reports', { body: {}, status: 400 })
    const report = await request('/reports', { body, status: 201 })
    await request('/events', { body: { type: 'failure', problemId: 'p1' } })
    const admin = (await request('/admin', { cookie })).data
    assert.equal(admin.users, 2)
    assert.equal(admin.reports[0].id, report.data.id)
    assert.deepEqual(admin.analytics, [{ problemId: 'p1', type: 'failure', count: 1 }])
    await request('/admin/reports/' + report.data.id, { method: 'PATCH', body: { status: 'resolved' }, cookie })
    const update = suspended => request('/admin/users/' + other.data.user.id, { method: 'PATCH', body: { suspended }, cookie })
    await update(true)
    await request('/auth/login', { body: second, status: 401 })
    await update(false)
    await request('/sync', { cookie: other.cookie, status: 401 })
    await request('/auth/login', { body: second })
    assert.equal((await request('/admin', { cookie })).data.reports[0].status, 'resolved')
  })

  await t.test('Deleting the account removes its snapshot and access', async () => {
    await request('/auth/account', { cookie, method: 'DELETE', body: { password: second.password }, status: 401 })
    await request('/auth/account', { cookie, method: 'DELETE', body: { password: credentials.password } })
    await request('/sync', { cookie, status: 401 })
    const replacement = await request('/auth/signup', { body: credentials })
    assert.equal(replacement.data.user.admin, false)
    assert.deepEqual((await request('/sync', { cookie: replacement.cookie })).data, { revision: 0, data: null })
  })
})

test('Provider adapter contracts with local HTTP fixtures', async t => {
  const seen = []
  const key = randomBytes(32).toString('hex')
  const provider = await start(t, createServer(async (req, res) => {
    let text = ''
    for await (const chunk of req) text += chunk
    const body = text ? JSON.parse(text) : {}
    seen.push({ url: req.url, body })
    res.setHeader('content-type', 'application/json')
    if (req.url === '/runtimes') return res.end(JSON.stringify([{ language: 'java', version: '17' }]))
    if (req.url === '/execute') return res.end(JSON.stringify({ run: { stdout: body.stdin, stderr: '', code: 0 } }))
    if (req.headers.authorization === 'Bearer ' + key && body.model === 'backup') {
      return res.end(JSON.stringify({ choices: [{ message: { content: 'fixture' } }] }))
    }
    res.writeHead(503).end('{}')
  }))
  const request = await apiFixture(t, {
    DATA_DIR: 'memory://', OLLAMA_URL: provider, OLLAMA_MODEL: 'local',
    AI_BASE_URL: provider, AI_MODEL: 'primary', AI_FALLBACK_MODEL: 'backup', AI_API_KEY: key,
    PISTON_URL: provider,
  })
  const cookie = (await request('/auth/signup', { body: account() })).cookie
  const body = { prompt: 'What is a list?' }
  const first = (await request('/tutor', { body, cookie })).data
  assert.deepEqual(seen.map(item => item.body.model), ['local', 'primary', 'backup'])
  assert.equal(first.answer, 'fixture')
  assert.equal(first.cached, false)
  assert.equal(first.remaining, 19)
  assert.equal((await request('/tutor', { body, cookie })).data.cached, true)
  assert.equal(seen.length, 3)
  assert.equal(seen[2].body.max_tokens, 768)
  await request('/tutor', { body: { prompt: 'x'.repeat(6001) }, cookie, status: 400 })
  assert.deepEqual((await request('/runtimes')).data.languages, ['Java'])
  const result = await request('/run', { cookie, body: { language: 'Java', code: 'sample', stdin: 'contract' } })
  assert.equal(result.data.stdout, 'contract')
  assert.equal(seen.at(-1).body.run_timeout, 3000)
  for (let count = 0; count < 5; count++) await request('/tutor', { body, cookie })
  await request('/tutor', { body, cookie, status: 429 })
})

test('GitHub links stay on the read-only contents endpoint', () => {
  assert.equal(contentUrl('https://github.com/example/demo'), 'https://api.github.com/repos/example/demo/readme')
  assert.equal(contentUrl('https://github.com/example/demo/blob/main/src/sample%20file.js'),
    'https://api.github.com/repos/example/demo/contents/src/sample%20file.js?ref=main')
  assert.equal(contentUrl('https://example.org/example/demo/blob/main/index.js'), null)
  assert.equal(contentUrl('https://github.com/example/demo/blob/main/%2e%2e/users'), null)
  assert.equal(contentUrl('https://github.com/example/demo/blob/main/src/%2Ffile'), null)
})

test('PGlite retains snapshots across restart and enforces the daily AI budget', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'codeorigin-test-'))
  t.after(() => rm(directory, { recursive: true }))
  const config = { DATA_DIR: join(directory, 'postgres') }
  const first = await connect(config)
  let id
  try {
    const result = await first.one(`INSERT INTO members (id,email,password_hash,snapshot,revision)
      VALUES (gen_random_uuid(),$1,'fixture',$2::jsonb,5) RETURNING id`, [account().email, '{"draft":"kept"}'])
    id = result.id
    await first.rows(`INSERT INTO tutor_usage (member_id,day,requests)
      VALUES ($1,(now() AT TIME ZONE 'UTC')::date,20)`, [id])
  } finally {
    await first.close()
  }
  const reopened = await connect(config)
  t.after(() => reopened.close())
  assert.deepEqual(await reopened.one('SELECT snapshot,revision FROM members WHERE id=$1', [id]),
    { snapshot: { draft: 'kept' }, revision: 5 })
  const model = createTutor(reopened, { OLLAMA_URL: 'http://127.0.0.1:1', OLLAMA_MODEL: 'local' })
  assert.equal(await model.remaining(id), 0)
  const res = { status(status) { this.code = status; return this }, json(body) { this.body = body } }
  await model.tutor({ body: { prompt: 'quota check' }, user: { id } }, res)
  assert.equal(res.code, 429)
  assert.equal(res.body.remaining, 0)
})
