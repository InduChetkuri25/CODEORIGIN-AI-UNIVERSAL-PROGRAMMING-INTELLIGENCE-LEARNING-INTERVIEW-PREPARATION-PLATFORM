import { randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import jwt from 'jsonwebtoken'
import { rateLimit } from 'express-rate-limit'

const derive = promisify(scrypt)
const week = 7 * 24 * 60 * 60 * 1000
const cookieName = 'co_session'
const issuer = 'codeorigin'

export function limit(requests, minutes = 1) {
  return rateLimit({
    windowMs: minutes * 60_000,
    limit: requests,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many requests. Please wait before trying again.' },
  })
}

async function passwordKey(password, salt) {
  // Bound the memory cost per login, with a random salt for each account.
  return derive(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 })
}

async function hash(password) {
  const salt = randomBytes(16).toString('hex')
  const key = await passwordKey(password, salt)
  return salt + ':' + key.toString('hex')
}

async function matches(password, stored) {
  const [salt, expected] = stored ? stored.split(':') : ['unknown', '00'.repeat(64)]
  const actual = await passwordKey(password, salt)
  return timingSafeEqual(actual, Buffer.from(expected, 'hex')) && !!stored
}

export function requireUser(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Sign in to use this feature.' })
  next()
}

export function addAuth(api, db, config, tutor, revoke) {
  const secret = config.JWT_SECRET || randomBytes(64)
  if (Buffer.byteLength(secret) < 32) throw new Error('JWT_SECRET must have at least 32 bytes.')
  const publicUser = ({ id, email }) => ({ id, email, admin: id === config.ADMIN_USER_ID })
  const cookieOptions = req => ({
    path: '/api',
    httpOnly: true,
    sameSite: config.GITHUB_APP_CLIENT_ID ? 'lax' : 'strict',
    secure: config.COOKIE_SECURE === 'true' || req.secure || req.get('x-forwarded-proto') === 'https',
  })

  api.use(async (req, res, next) => {
    const token = req.get('cookie')?.split(/;\s*/).find(c => c.startsWith(cookieName + '='))?.slice(cookieName.length + 1)
    if (token) {
      let claims
      try {
        claims = jwt.verify(token, secret, { algorithms: ['HS256'], issuer })
      } catch {
        res.clearCookie(cookieName, cookieOptions(req))
      }
      if (claims) {
        const member = await db.one(`SELECT m.id, m.email FROM sessions s JOIN members m ON s.member_id=m.id
          WHERE s.id=$1 AND m.id=$2 AND s.expires > now() AND NOT m.suspended`, [claims.jti, claims.sub])
        if (member) {
          req.user = publicUser(member)
          req.sessionId = claims.jti
        }
      }
    }
    next()
  })

  api.get('/auth/session', async (req, res) => {
    const remaining = req.user ? await tutor.remaining(req.user.id) : 0
    res.json({ user: req.user || null, aiAvailable: tutor.available, remaining })
  })

  async function signIn(req, res, member) {
    const sessionId = randomUUID()
    const token = jwt.sign({}, secret, { subject: member.id, jwtid: sessionId, issuer, expiresIn: '7d' })
    await db.rows('INSERT INTO sessions (id, member_id, expires) VALUES ($1,$2,$3)', [
      sessionId, member.id, new Date(Date.now() + week).toISOString(),
    ])
    if (req.sessionId) {
      await db.rows('DELETE FROM sessions WHERE id=$1', [req.sessionId])
      revoke(req.sessionId)
    }
    res.cookie(cookieName, token, { ...cookieOptions(req), maxAge: week })
    res.json({ user: publicUser(member), aiAvailable: tutor.available, remaining: await tutor.remaining(member.id) })
  }

  api.post(['/auth/signup', '/auth/login'], limit(15, 10), async (req, res) => {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : ''
    const password = req.body.password
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        || typeof password !== 'string' || password.length < 8 || password.length > 256) {
      return res.status(400).json({ error: 'Enter a valid email and a password of 8–256 characters.' })
    }
    if (req.path === '/auth/signup') {
      const member = await db.one(`INSERT INTO members (id, email, password_hash)
        VALUES ($1,$2,$3) ON CONFLICT (email) DO NOTHING RETURNING id, email`,
      [randomUUID(), email, await hash(password)])
      if (!member) return res.status(409).json({ error: 'This email is already registered. Try signing in.' })
      return signIn(req, res, member)
    }
    const member = await db.one('SELECT * FROM members WHERE email=$1', [email])
    if (!await matches(password, member?.password_hash) || member.suspended) {
      return res.status(401).json({ error: 'Sign-in failed. Check your credentials or account status.' })
    }
    return signIn(req, res, member)
  })

  api.post('/auth/logout', async (req, res) => {
    if (req.sessionId) await db.rows('DELETE FROM sessions WHERE id=$1', [req.sessionId])
    revoke(req.sessionId)
    res.clearCookie(cookieName, cookieOptions(req)).json({ ok: true })
  })

  api.delete('/auth/account', requireUser, limit(5, 10), async (req, res) => {
    const { password } = req.body
    const member = await db.one('SELECT password_hash FROM members WHERE id=$1', [req.user.id])
    if (typeof password !== 'string' || password.length > 256 || !await matches(password, member?.password_hash)) {
      return res.status(401).json({ error: 'Confirm your current password to delete this account.' })
    }
    await db.rows('DELETE FROM members WHERE id=$1', [req.user.id])
    revoke(req.sessionId)
    res.clearCookie(cookieName, cookieOptions(req)).json({ ok: true })
  })
}
