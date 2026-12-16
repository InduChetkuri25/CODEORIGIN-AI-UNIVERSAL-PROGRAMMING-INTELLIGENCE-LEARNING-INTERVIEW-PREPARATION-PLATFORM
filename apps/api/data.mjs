import { randomUUID } from 'node:crypto'
import { limit, requireUser } from './auth.mjs'

function validId(value) {
  return typeof value === 'string' && /^[\p{L}\p{N}_.:/ -]{1,100}$/u.test(value)
}

export function addData(api, db) {
  api.get('/sync', requireUser, async (req, res) => {
    const state = await db.one('SELECT revision, snapshot AS data FROM members WHERE id=$1', [req.user.id])
    res.json(state)
  })

  api.put('/sync', requireUser, limit(60), async (req, res) => {
    const { revision, data } = req.body
    if (!Number.isSafeInteger(revision) || revision < 0 || revision > 2147483646
        || !data || Array.isArray(data) || typeof data !== 'object') {
      return res.status(400).json({ error: 'Provide an object snapshot and a non-negative integer revision.' })
    }
    // A repeated identical PUT after a lost response should succeed without a second revision.
    const state = await db.one(`UPDATE members SET snapshot=$1::jsonb,
      revision=revision + CASE WHEN snapshot=$1::jsonb THEN 0 ELSE 1 END
      WHERE id=$2 AND NOT suspended AND (revision=$3 OR snapshot=$1::jsonb) RETURNING revision`,
    [JSON.stringify(data), req.user.id, revision])
    if (state) return res.json(state)
    const current = await db.one('SELECT revision, snapshot AS data FROM members WHERE id=$1', [req.user.id])
    if (!current) return res.status(401).json({ error: 'Sign in again to sync.' })
    res.status(409).json({ ...current, error: 'Another device saved changes. Choose which version to keep.' })
  })

  api.post('/reports', limit(10, 10), async (req, res) => {
    const { problemId, message } = req.body
    if (!validId(problemId) || typeof message !== 'string' || !message.trim() || message.length > 2000) {
      return res.status(400).json({ error: 'Choose a problem and describe the issue in up to 2,000 characters.' })
    }
    const id = randomUUID()
    await db.rows('INSERT INTO reports (id,problem_id,message,member_id) VALUES ($1,$2,$3,$4)',
      [id, problemId, message.trim(), req.user?.id || null])
    res.status(201).json({ id })
  })

  // Only retain counts, with no per-learner event stream or crash payload.
  api.post('/events', limit(30), async (req, res) => {
    const { type, problemId = 'app' } = req.body
    if (!['attempt', 'failure', 'solved', 'crash'].includes(type) || !validId(problemId)) {
      return res.status(400).json({ error: 'Unsupported event.' })
    }
    await db.rows(`INSERT INTO analytics (type,problem_id,count) VALUES ($1,$2,1)
        ON CONFLICT (problem_id,type) DO UPDATE SET count=analytics.count+1`, [type, problemId])
    res.json({ ok: true })
  })

  api.use('/admin', requireUser, (req, res, next) => {
    if (!req.user.admin) return res.status(403).json({ error: 'Administrator access required.' })
    next()
  })
  api.get('/admin', async (req, res) => {
    const { users } = await db.one('SELECT count(*)::integer AS users FROM members')
    const { usage } = await db.one(`SELECT COALESCE(sum(requests),0)::integer AS usage
      FROM tutor_usage WHERE day=(now() AT TIME ZONE 'UTC')::date`)
    const members = await db.rows('SELECT id,email,suspended FROM members ORDER BY created_at DESC LIMIT 500')
    const reports = await db.rows(`SELECT id, problem_id AS "problemId", message, status
      FROM reports ORDER BY (status='open') DESC, created_at DESC LIMIT 500`)
    const analytics = await db.rows('SELECT problem_id AS "problemId", type, count FROM analytics ORDER BY count DESC LIMIT 500')
    res.json({ users, usage, members, reports, analytics })
  })
  api.patch('/admin/reports/:id', async (req, res) => {
    const { status } = req.body
    if (!['open', 'resolved', 'dismissed'].includes(status)) return res.status(400).json({ error: 'Unknown report status.' })
    const report = await db.one('UPDATE reports SET status=$1 WHERE id::text=$2 RETURNING id,status', [status, req.params.id])
    if (!report) return res.status(404).json({ error: 'Report missing.' })
    res.json(report)
  })
  api.patch('/admin/users/:id', async (req, res) => {
    const { suspended } = req.body
    const { id } = req.params
    if (typeof suspended !== 'boolean' || id === req.user.id) {
      return res.status(400).json({ error: 'Choose a different user and set their suspension status.' })
    }
    const member = await db.one(`WITH updated AS (
        UPDATE members SET suspended=$1 WHERE id::text=$2 RETURNING id,suspended
      ), revoked AS (
        DELETE FROM sessions USING updated WHERE sessions.member_id=updated.id AND updated.suspended
      ) SELECT * FROM updated`, [suspended, id])
    if (!member) return res.status(404).json({ error: 'User missing.' })
    res.json(member)
  })
}
