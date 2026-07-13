# Self-Hosting

## Prerequisites

- Docker Engine or Docker Desktop with Docker Compose.
- Enough persistent disk space for PostgreSQL data and uploaded files.
- A production hostname and TLS-terminating reverse proxy for internet-facing
  deployments.

## Start the Stack

The Clerk publishable and secret keys are required for web and API startup. For
local evaluation, copy the Compose template and replace those two placeholders:

```bash
cp .env.example .env
```

For production, start from the production template and replace every required
value before starting:

```bash
cp .env.production.example .env
```

Set the public app and API URLs, the production PostgreSQL connection, the
Clerk production keys, and the Clerk webhook signing secret. Production startup
rejects placeholder Clerk values.

All services read the canonical `CLERK_PUBLISHABLE_KEY` and
`CLERK_SECRET_KEY` names from the repository-root `.env`. The webhook secret is
optional for local startup. Without it, `/v1/webhooks/clerk` returns `503` and
deleting a Clerk account will not remove that user's Watch Time data. Configure
the `user.deleted` webhook before using account deletion or deploying publicly.
Recreate the web and API containers after rotating Clerk keys so every service
uses the new pair:

```bash
docker compose up -d --build --force-recreate web api
```

Build and start all services, then inspect their state:

```bash
docker compose up -d --build
docker compose ps
docker compose logs migrate
```

The `migrate` service exits successfully after applying the schema; the API and
worker start only after it completes. For the default local configuration, open
`http://localhost:8080`. Caddy routes `/api/*` to the API and all other paths to
the web app. Direct service ports `3000` and `4000` are also exposed.

Check service health with:

```bash
curl http://localhost:4000/health/live
curl http://localhost:4000/health/ready
```

Configuration is validated at startup. See
`docs/configuration/environment.md` for every required variable, template
selection, and production secret checks. See
`docs/operations/migrations.md` for migration behavior and manual commands.

Persistent data lives in:

- `postgres_data`: PostgreSQL data.
- `app_data`: local uploads, staged imports, and generated exports.

Stopping containers does not remove these volumes:

```bash
docker compose down
```

Do not add `--volumes` unless you intend to delete the database and application
data.

## Upgrade

Before upgrading a production installation, back up PostgreSQL and the
`app_data` volume. Then pull the new code and rebuild:

```bash
docker compose up -d --build
docker compose ps
docker compose logs migrate
```

The migration runner is idempotent and applies only migration files that have
not already been recorded. Follow [Backup and Restore](backups.md) before every
upgrade and verify the resulting checksums before replacing containers.
