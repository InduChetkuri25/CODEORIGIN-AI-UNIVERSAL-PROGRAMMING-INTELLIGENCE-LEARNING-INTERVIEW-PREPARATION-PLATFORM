# CodeOrigin server

Run these commands from the repository root with Node.js 24 and npm.

```sh
npm ci
npm run build
npm start
```

The server listens on all interfaces on port 3000 by default. It serves the built app and same-origin API. Check readiness with `curl -fsS http://127.0.0.1:3000/healthz`. A healthy database returns `{"ok":true}`. For development, keep the server running and use `npm run dev` in a second terminal. Vite proxies API requests to port 3000. Use HTTPS when accessing the app from a phone or a remote laptop.

Run `node --test tests/api.test.mjs` independently of the web build. Tests use disposable PGlite databases and local HTTP fixtures for model and sandbox contracts. They require no external provider credentials.

## Server configuration

Use the server process environment for all settings. Keep credentials outside the web build and source tree. Node can load a local, ignored environment file via `node --env-file=.env apps/api/server.mjs`. Avoid the `VITE_` prefix for any server setting.

| Variable | Purpose |
| --- | --- |
| `PORT` | HTTP port, default 3000. |
| `DATA_DIR` | Persistent PostgreSQL-compatible PGlite directory, default `.data/postgres` relative to the project. Use one server process per directory. |
| `DATABASE_URL` | Optional external PostgreSQL URL. Takes precedence over PGlite. Use a dedicated database with permissions to create and update the schema, and verified TLS for remote connections. |
| `JWT_SECRET` | At least 32 random bytes of signing key material. When omitted, sessions expire at process restart. Accounts and synced data persist. Use the same protected value on all replicas. |
| `PUBLIC_ORIGIN` | Browser-facing HTTPS origin if the proxy rewrites the request host. Required for GitHub authorization. Include a non-default port if used. |
| `COOKIE_SECURE` | Set to `true` for HTTPS deployment. Cookies also get Secure on HTTPS or when the trusted reverse proxy sets X-Forwarded-Proto to https. |
| `TRUST_PROXY_HOPS` | Number of known reverse proxy hops for client IP rate limiting. Default 0. Only enable behind a proxy that overwrites forwarding headers. |
| `ADMIN_USER_ID` | One existing account UUID granted access to moderation and aggregate usage. No account has admin access by default. |
| `OLLAMA_URL`, `OLLAMA_MODEL` | Optional Ollama server origin and installed model name. Loopback HTTP is supported on the API host. The app downloads no model. |
| `AI_BASE_URL`, `AI_MODEL`, `AI_API_KEY` | Optional HTTPS OpenAI-compatible API base including the version path, primary model and bearer credential. The server appends `/chat/completions`. |
| `AI_FALLBACK_MODEL` | Optional alternate model at the same endpoint. |
| `PISTON_URL`, `PISTON_TOKEN` | Optional HTTPS base ending in `/api/v2` and optional bearer credential for a separately managed Piston service. |
| `GITHUB_APP_CLIENT_ID`, `GITHUB_APP_CLIENT_SECRET` | GitHub App user authorization credentials. Configure the app for read-only Contents and mandatory Metadata access only. Install on selected repositories. |

For temporary administrator access, register normally, then obtain the authenticated user's `id` from `/api/auth/session` in the same browser. Supply that UUID to the server as `ADMIN_USER_ID` and restart. Sign in again if the signing secret changed. The Administration page lets the operator handle question reports, suspend or restore accounts and inspect aggregate content feedback. Lists are capped at 500 records.

### Data and credentials

- Accounts use scrypt with individual salts. A signed HttpOnly cookie identifies a revocable server session expiring after seven days. Account deletion checks the password and cascades through account-bound records. A user must separately clear local device data. Email ownership verification and account recovery require additional infrastructure.
- Sync uses per-account JSON snapshots with compare-and-swap revisions and a 10 MiB request limit. A conflict returns HTTP 409 with the current snapshot and revision. Repeating a write with an identical snapshot is idempotent. Disabling sync retains the last server snapshot until account deletion.
- Signed-in reports are deleted with the account. Guest reports are independent. Reports contain user-entered text, so avoid including secrets. Analytics stores only aggregate topic or problem counters. IP-based rate limits are process-local. Use an upstream shared limiter across replicas.
- Tutor requests require sign-in. Cached answers are private to each account and expire after 24 hours. The request cache key hashes the prompt and optional image. Uncached requests try configured Ollama first, then the primary and alternate chat models. Questions and optional images may therefore go to those services, subject to their retention policies. Configure a local service alone for local-only inference on the API host. A successful uncached answer consumes one of 20 daily requests per account, resetting at midnight UTC. Each attempt accepts up to 6,000 UTF-8 prompt bytes and one image up to 2 MiB, and caps requested output at 768 tokens. Actual provider billing, image token use and provider limits vary. Eight tutor requests per IP per minute include cache hits. No available model returns HTTP 503 for offline tutor fallback.
- Piston availability comes from its live runtime inventory. The client confirms sharing source and input before a run. Compile limits are 6 s wall time, 5 s CPU and 512 MiB. Run limits are 3 s wall time, 2 s CPU and 256 MiB. Enforce these and disable outbound networking in the external sandbox. This API forwards requested limits and never executes submitted code itself. Run requests are limited to 10 per IP per minute.
- The GitHub App callback is `/api/github/callback` at `PUBLIC_ORIGIN`. The flow uses PKCE, per-session state and a short-lived in-memory token. Keep an OAuth flow on one server instance. The app reads one UTF-8 file or README up to 512 KiB from GitHub's contents API. File URLs require a single-component ref or commit SHA. Disconnect clears the local link. Revoke the GitHub grant through GitHub Settings → Applications. The server discards local tokens after 30 minutes.
- Persistent storage is required when deploying the embedded database. Keep a protected backup before moving or upgrading that directory. Do not serve the repository root or database directory as static content.
