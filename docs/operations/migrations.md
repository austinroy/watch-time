# Migrations

Database migrations live in `packages/database/src/migrations`.

Current migrations are:

```text
0001_initial_identity_media.sql
0002_clerk_auth.sql
```

The Clerk migration removes local password hashes and the sessions table after
authentication ownership moves to Clerk.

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

The migration and seed commands use the shared config loader, including local
defaults and `.env` files. For local development:

```bash
docker compose up -d postgres
pnpm db:migrate
```

Override `DATABASE_URL` only when PostgreSQL is not using the standard local
connection.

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
