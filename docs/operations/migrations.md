# Migrations

Database migrations live in `packages/database/src/migrations`.

The first migration is:

```text
0001_initial_identity_media.sql
```

It creates the initial identity and media-tracking foundation:

- users;
- auth identities;
- sessions;
- media;
- external IDs;
- series;
- seasons;
- episodes;
- watch events;
- user media state;
- watchlist entries;
- ratings.

For local development, start PostgreSQL and export the host-oriented database
URL before running the migration command. The application config loader reads
`.env`, but the standalone migration and seed scripts read `DATABASE_URL`
directly from the process environment:

```bash
docker compose up -d postgres
set -a
source .env
set +a
pnpm db:migrate
```

or directly through the package:

```bash
pnpm --filter @watch-time/database migrate
```

Docker Compose includes a one-shot `migrate` service. The API and worker wait for that service to complete successfully before starting:

```bash
docker compose up -d --build
docker compose ps
```

To run or inspect the migration service separately:

```bash
docker compose run --rm migrate
docker compose logs migrate
```

The runner records applied files in `schema_migrations`, applies each file in a
transaction, and skips migrations that have already run. Run migrations after
pulling changes and before starting application processes against the updated
code. Back up production data before applying a new migration.
