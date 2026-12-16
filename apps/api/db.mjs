import { mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = fileURLToPath(new URL('../../', import.meta.url))

// Keep schema and statements compatible with PostgreSQL and embedded PGlite.
const schema = [
  `CREATE TABLE IF NOT EXISTS members (
    id uuid PRIMARY KEY, email text UNIQUE NOT NULL, password_hash text NOT NULL,
    suspended boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(),
    revision integer NOT NULL DEFAULT 0, snapshot jsonb
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    id uuid PRIMARY KEY, member_id uuid NOT NULL REFERENCES members ON DELETE CASCADE,
    expires timestamptz NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS sessions_member_idx ON sessions (member_id)`,
  `CREATE TABLE IF NOT EXISTS tutor_usage (
    member_id uuid REFERENCES members ON DELETE CASCADE,
    day date, requests integer NOT NULL, PRIMARY KEY (member_id, day)
  )`,
  `CREATE TABLE IF NOT EXISTS tutor_cache (
    member_id uuid REFERENCES members ON DELETE CASCADE, digest text,
    answer text NOT NULL, provider text NOT NULL, expires timestamptz NOT NULL,
    PRIMARY KEY (member_id, digest)
  )`,
  `CREATE TABLE IF NOT EXISTS reports (
    id uuid PRIMARY KEY, problem_id text NOT NULL, message text NOT NULL,
    member_id uuid REFERENCES members ON DELETE CASCADE, status text NOT NULL DEFAULT 'open',
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS analytics (
    problem_id text, type text, count integer NOT NULL, PRIMARY KEY (problem_id, type)
  )`,
]

export async function connect(config) {
  let db
  if (config.DATABASE_URL) {
    const { Pool } = await import('pg')
    const pool = new Pool({ connectionString: config.DATABASE_URL, connectionTimeoutMillis: 8000 })
    db = { query: pool.query.bind(pool), close: () => pool.end() }
  } else {
    const { PGlite } = await import('@electric-sql/pglite')
    const directory = config.DATA_DIR || resolve(root, '.data/postgres')
    if (directory !== 'memory://') await mkdir(dirname(directory), { recursive: true, mode: 0o700 })
    db = new PGlite(directory)
  }
  try {
    for (const statement of schema) await db.query(statement)
  } catch (error) {
    await db.close()
    throw error
  }
  return {
    async one(sql, args) { return (await db.query(sql, args)).rows[0] },
    async rows(sql, args) { return (await db.query(sql, args)).rows },
    close: () => db.close(),
  }
}

export async function prune(db) {
  await db.rows('DELETE FROM sessions WHERE expires <= now()')
  await db.rows('DELETE FROM tutor_cache WHERE expires <= now()')
  await db.rows("DELETE FROM tutor_usage WHERE day < (now() AT TIME ZONE 'UTC')::date")
}
