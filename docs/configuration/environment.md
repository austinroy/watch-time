# Environment Configuration

Watch Time validates configuration per service through `@watch-time/config`.
The loader reads `.env`, `.env.<APP_ENV>`, `.env.local`, and
`.env.<APP_ENV>.local` from the repository root, in that order. Later local
files override earlier files, and real process environment variables override
all files.

## Clerk setup

Copy the development template first:

```bash
cp .env.development.example .env
```

The preferred setup uses the Clerk CLI from the repository root:

```bash
clerk auth login
clerk link --app app_3GRzFVcoQL6GIVorU1fgu0AKJLL
clerk env pull
clerk doctor --json
```

After pulling keys, ensure the repository-root `.env` contains the canonical
React Router names `CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`. Do not use
the Next.js-only `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` name. If the CLI writes to
another local env file, move the two values into the root `.env` used by all
workspace services.

As a manual fallback, open Clerk Dashboard **API keys**, copy the publishable
and secret keys, and replace the two placeholders in `.env`.

| Variable | Used by | Source |
|---|---|---|
| `CLERK_PUBLISHABLE_KEY` | web server, API | Clerk publishable key (`pk_test_...` or `pk_live_...`). |
| `CLERK_SECRET_KEY` | web server, API | Clerk secret key; never expose to browser code. |
| `CLERK_WEBHOOK_SIGNING_SECRET` | API webhook | Optional for startup; required to receive `user.deleted` events. |

The publishable key is safe for Clerk to send to the browser through its root
loader. Do not create `VITE_` or `NEXT_PUBLIC_` copies. The React Router server
and API both use the canonical Clerk variable names above. Never commit `.env`
or expose `CLERK_SECRET_KEY` in browser code, logs, screenshots, or support
requests.

Keep the publishable and secret keys together in the same highest-precedence
env file. For example, a `CLERK_SECRET_KEY` in `.env.local` overrides the value
in `.env`; its matching `CLERK_PUBLISHABLE_KEY` must be in `.env.local` too.
Mixing keys from different Clerk instances produces valid-looking sessions that
the API rejects.

Create a Clerk webhook subscription for `user.deleted` pointing to the public
API endpoint `/v1/webhooks/clerk`, then copy that endpoint's signing secret into
`CLERK_WEBHOOK_SIGNING_SECRET`. Until configured, the endpoint returns `503`.
Local webhook testing requires a public tunnel because Clerk delivers events
from its servers.

## Local defaults

PostgreSQL, URLs, storage, and worker settings retain development defaults. Only
`CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` are required for web and API
startup. `CLERK_WEBHOOK_SIGNING_SECRET` may remain empty during basic local
development.

| Variable | Default |
|---|---|
| `APP_ENV` | `development` |
| `APP_URL` | `http://localhost:3000` |
| `API_URL` | `http://localhost:4000` |
| `DATABASE_URL` | `postgresql://watch_time:watch_time@localhost:5432/watch_time` |
| `HOST` | `0.0.0.0` |
| `PORT` | `4000` |
| `STORAGE_DRIVER` | `local` |
| `STORAGE_LOCAL_PATH` | `/tmp/watch-time/uploads` |
| `WORKER_CONCURRENCY` | `4` |
| `WORKER_POLL_INTERVAL_MS` | `1000` |
| `WORKER_SHUTDOWN_TIMEOUT_MS` | `30000` |
| `LOG_LEVEL` | `info` |

In production, Clerk tokens are restricted to `APP_URL` as their authorized
party. Development still verifies the token signature and Clerk instance but
allows alternate localhost ports, since React Router selects the next available
port when `3000` is already occupied.

## Clerk 401 after sign-in

If Clerk shows an authenticated session but a dashboard or import loader fails
with `ApiRequestError: API request failed: 401`, check the following:

1. Use `CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`; remove framework-specific
   aliases such as `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and
   `VITE_CLERK_PUBLISHABLE_KEY`.
2. Confirm both keys came from the same Clerk application and instance. Use two
   test keys together (`pk_test_...` and `sk_test_...`) or two live keys together
   (`pk_live_...` and `sk_live_...`).
3. Check `.env.local` and `.env.development.local` for values overriding `.env`.
4. Stop and restart `pnpm dev` after changing any key; existing processes and
   browser sessions may still hold the previous configuration.
5. Sign out and sign back in to issue a fresh session token.

Do not paste full keys into terminal output or issue reports. Compare prefixes,
source application, and environment-file location instead.

## Production

Start from `.env.production.example`. Production requires public app/API URLs,
the PostgreSQL connection, live Clerk keys, and the webhook signing secret.
Missing or placeholder Clerk values are rejected. Use keys from the same Clerk
production instance; do not mix `pk_live_`, `sk_live_`, and webhook values from
different instances. Keep `.env` out of version control.

## Optional variables

| Variable | Default | Notes |
|---|---|---|
| `TMDB_API_TOKEN` | empty | Required when TMDb metadata is enabled. |
| `IMPORT_MAX_COMPRESSED_BYTES` | `104857600` | Compressed upload limit. |
| `IMPORT_MAX_UNCOMPRESSED_BYTES` | `1073741824` | Extracted archive limit. |
| `IMPORT_MAX_FILE_COUNT` | `1000` | Maximum archive entry count. |
| `IMPORT_RAW_RETENTION` | `delete_after_success` | Also accepts `retain_forever` and `retain_days:<n>`. |
| `WORKER_CONCURRENCY` | `4` | Concurrent background jobs. |
| `LOG_LEVEL` | `info` | `trace`, `debug`, `info`, `warn`, `error`, or `fatal`. |
