# Self-Hosting

## Prerequisites

- Docker Engine or Docker Desktop with Docker Compose.
- Enough persistent disk space for PostgreSQL data and uploaded files.
- A production hostname and TLS-terminating reverse proxy for internet-facing
  deployments.

## Start the Stack

Copy the Compose-oriented environment template:

```bash
cp .env.example .env
```

For anything beyond local evaluation, update `APP_ENV`, `APP_URL`, `API_URL`,
the PostgreSQL credentials, and both signing secrets before starting. The
database credentials in `.env` must match the `postgres` service environment in
`docker-compose.yml`.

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
not already been recorded. A deployment-specific backup and restore runbook is
still required before public release.
