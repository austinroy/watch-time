# Environment Configuration

Watch Time validates configuration per service through `@watch-time/config`.
The API, web server, worker, and database commands each validate only the values
they consume.

The loader reads `.env`, `.env.<APP_ENV>`, `.env.local`, and
`.env.<APP_ENV>.local` from the repository root. Real environment variables win
over file values.

## Local Development

No `.env` file is required for the standard local setup. Development defaults
provide the local URLs, PostgreSQL connection, signing keys, storage path, and
runtime settings.

Copy `.env.development.example` to `.env` only to override optional settings:

```bash
cp .env.development.example .env
```

The built-in development defaults are:

| Variable | Default |
|---|---|
| `APP_ENV` | `development` |
| `APP_MODE` | `multi_user` |
| `APP_URL` | `http://localhost:3000` |
| `API_URL` | `http://localhost:4000` |
| `DATABASE_URL` | `postgresql://watch_time:watch_time@localhost:5432/watch_time` |
| `HOST` | `0.0.0.0` |
| `PORT` | `4000` |
| `STORAGE_DRIVER` | `local` |
| `STORAGE_LOCAL_PATH` | `/tmp/watch-time/uploads` |
| `WORKER_CONCURRENCY` | `4` |
| `LOG_LEVEL` | `info` |

Development signing keys are intentionally predictable and must never be used
in production.

Docker Compose supplies its internal `api` and `postgres` hostnames directly,
so it also starts without an `.env` file. Copy `.env.example` only for Compose
overrides such as `APP_MODE`, `TMDB_API_TOKEN`, or `LOG_LEVEL`.

## Production Requirements

Start from the production template:

```bash
cp .env.production.example .env
```

Production requires these explicit values:

| Variable | Used by | Source |
|---|---|---|
| `APP_URL` | API, web | Public web origin. |
| `API_URL` | web | API URL reachable by the web server. |
| `DATABASE_URL` | API, worker, database commands | PostgreSQL provider or deployment credentials. |
| `SESSION_SECRET` | API | Independent random value of at least 32 characters. |
| `API_TOKEN_SIGNING_KEY` | API | A second independent random value of at least 32 characters. |

Generate each secret separately:

```bash
openssl rand -base64 48
```

Production rejects missing values, known development keys, and secrets
containing `change-me`. Keep `.env` out of version control.

## Optional Variables

| Variable | Default | Notes |
|---|---|---|
| `APP_MODE` | `multi_user` | `single_user` bypasses login with the default local profile. |
| `TMDB_API_TOKEN` | empty | Required when TMDb metadata integration is enabled. |
| `IMPORT_MAX_COMPRESSED_BYTES` | `104857600` | Compressed upload limit. |
| `IMPORT_MAX_UNCOMPRESSED_BYTES` | `1073741824` | Extracted archive limit. |
| `IMPORT_MAX_FILE_COUNT` | `1000` | Maximum archive entry count. |
| `IMPORT_RAW_RETENTION` | `delete_after_success` | Also accepts `retain_forever` and `retain_days:<n>`. |
| `WORKER_CONCURRENCY` | `4` | Concurrent background jobs. |
| `LOG_LEVEL` | `info` | `trace`, `debug`, `info`, `warn`, `error`, or `fatal`. |

## Troubleshooting

Run commands from the repository root so the loader can find environment files.
If an unexpected value is used, check your shell environment: exported values
override every environment file, including empty or stale values.
