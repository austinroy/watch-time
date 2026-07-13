# Environment Configuration

Watch Time validates configuration per service through `@watch-time/config`.
The loader reads `.env`, `.env.<APP_ENV>`, `.env.local`, and
`.env.<APP_ENV>.local` from the repository root. Real environment variables win.

## Clerk setup

Create a Clerk application, then copy its keys from Clerk Dashboard **API
keys**. Copy the development template and replace all Clerk placeholders:

```bash
cp .env.development.example .env
```

| Variable | Used by | Source |
|---|---|---|
| `VITE_CLERK_PUBLISHABLE_KEY` | web browser | Clerk publishable key. |
| `CLERK_PUBLISHABLE_KEY` | API | The same Clerk publishable key. |
| `CLERK_SECRET_KEY` | web server, API | Clerk secret key; never expose to browser code. |
| `CLERK_WEBHOOK_SIGNING_SECRET` | API | Signing secret from the Clerk webhook endpoint. |

Create a Clerk webhook subscription for `user.deleted` pointing to the public
API endpoint `/v1/webhooks/clerk`. Local webhook testing requires a public
tunnel because Clerk delivers events from its servers.

## Local defaults

PostgreSQL, URLs, storage, and worker settings retain development defaults. Only
the Clerk values are required for web and API startup.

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
| `LOG_LEVEL` | `info` |

## Production

Start from `.env.production.example`. Production requires public app/API URLs,
the PostgreSQL connection, and live Clerk keys. Placeholder Clerk values are
rejected. Keep `.env` out of version control.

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
