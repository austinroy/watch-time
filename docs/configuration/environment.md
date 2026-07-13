# Environment Configuration

Watch Time validates configuration at process startup through `@watch-time/config`.

The config loader reads `.env`, `.env.<APP_ENV>`, `.env.local`, and `.env.<APP_ENV>.local` from the current working directory before validating. Real environment variables still win over file values.

Invalid or missing required values throw a `ConfigError` before the API, worker, or server-rendered web loader continues. Production also rejects placeholder secrets containing `change-me`.

## Example Files

- `.env.example`: Docker Compose-oriented local defaults. It uses `API_URL=http://api:4000` for server-to-server requests inside Compose.
- `.env.development.example`: local development outside containers.
- `.env.production.example`: production shape with placeholder values to replace.

Copy exactly one template to `.env` before starting the application:

```bash
# Applications running on the host
cp .env.development.example .env

# Complete stack running in Docker Compose
cp .env.example .env
```

Do not use the Compose template for host development: the `postgres` and `api`
hostnames resolve on the Compose network only. Keep `.env` out of version
control; it may contain database credentials and signing secrets.

For production, replace both secret placeholders with independent random
values. One way to generate each value is:

```bash
openssl rand -base64 48
```

After changing configuration, restart the affected application or Compose
service. Environment files are loaded from the current working directory, so
run pnpm commands from the repository root.

## Required Variables

| Variable | Required | Example | Notes |
|---|---:|---|---|
| `APP_ENV` | yes | `development` | `development`, `test`, or `production`. |
| `APP_MODE` | yes | `multi_user` | `single_user` or `multi_user`. If `single_user` is active, the system automatically authenticates requests under a default user profile (`default@watchtime.local`) and redirects visitors away from auth pages to the dashboard. |
| `APP_URL` | yes | `http://localhost:3000` | Public web origin. |
| `API_URL` | yes | `http://localhost:4000` | URL used by web/server clients to reach the API. |
| `DATABASE_URL` | yes | `postgresql://...` | PostgreSQL connection string. |
| `SESSION_SECRET` | yes | 32+ random chars | Rejected in production if it contains `change-me`. |
| `API_TOKEN_SIGNING_KEY` | yes | 32+ random chars | Rejected in production if it contains `change-me`. |
| `STORAGE_DRIVER` | yes | `local` | `local` or `s3`; S3 support is reserved for a later adapter. |
| `STORAGE_LOCAL_PATH` | yes for local | `/data/uploads` | Required when `STORAGE_DRIVER=local`. |

## Optional Variables With Defaults

| Variable | Default | Notes |
|---|---|---|
| `HOST` | `0.0.0.0` | API bind host. |
| `PORT` | `4000` | API bind port. |
| `TMDB_API_TOKEN` | empty | Required once metadata search is implemented. |
| `IMPORT_MAX_COMPRESSED_BYTES` | `104857600` | Upload archive compressed-size limit. |
| `IMPORT_MAX_UNCOMPRESSED_BYTES` | `1073741824` | Extracted archive limit. |
| `IMPORT_MAX_FILE_COUNT` | `1000` | Maximum archive entry count. |
| `IMPORT_RAW_RETENTION` | `delete_after_success` | Also supports `retain_forever` and `retain_days:<n>`. |
| `WORKER_CONCURRENCY` | `4` | Background worker concurrency. |
| `LOG_LEVEL` | `info` | `trace`, `debug`, `info`, `warn`, `error`, or `fatal`. |

## Troubleshooting

If startup reports required variables such as `APP_URL`, `DATABASE_URL`, or
`SESSION_SECRET` as missing, confirm that `.env` exists in the repository root
and was copied from the template for your runtime. Existing shell environment
variables override values from environment files, including empty or stale
values.
