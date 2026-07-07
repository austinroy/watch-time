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

Run migrations locally with:

```bash
pnpm db:migrate
```

or directly through the package:

```bash
pnpm --filter @watch-time/database migrate
```

Docker Compose includes a one-shot `migrate` service. The API and worker wait for that service to complete successfully before starting:

```bash
docker compose up migrate
docker compose up -d
```

The runner records applied files in `schema_migrations` and skips migrations that have already run.
