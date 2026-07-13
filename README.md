# Watch Time

Watch Time is an open-source, self-hostable media tracker for series and movies. It is bootstrapped from the Open-Source Media Tracker technical specification and is designed as an API-first modular monolith.

## Architecture

- `apps/web`: React Router Framework Mode web application.
- `apps/api`: Fastify public API under `/v1`.
- `apps/worker`: PostgreSQL-backed background worker entry point.
- `packages/contracts`: transport schemas, enums, and OpenAPI metadata.
- `packages/api-client`: typed client used by web, tests, and future mobile clients.
- `packages/domain`: framework-free domain rules.
- `packages/database`: Drizzle schema, migrations, repositories, and transaction helpers.
- `packages/importer-core`: provider-neutral import state, matching, and commit orchestration.
- `packages/importer-tvtime`: TV Time GDPR ZIP adapters.
- `packages/metadata`: metadata provider abstraction and TMDb adapter boundary.

## Quick Start

```bash
cp .env.example .env
pnpm install
pnpm dev
```

### Database Seeding
To populate the database with realistic mock data for testing (users, series, episodes, movie metrics, and ratings), run:

```bash
pnpm db:seed
```

Docker Compose is scaffolded for the target self-hosted topology:

```bash
cp .env.example .env
docker compose up -d
```

Environment variables are validated at startup. See [Environment Configuration](docs/configuration/environment.md) for required values, single-user mode bypass instructions, and production notes.

## First Vertical Slice

The first implementation target is:

1. Start the stack with Docker Compose.
2. Register or bootstrap a user.
3. Log in.
4. Search for a series.
5. Open the series.
6. Mark one episode watched.
7. Reload the page.
8. See persisted progress.
9. Call the same API through `packages/api-client`.

## Non-Negotiables

- The API is canonical; the web app does not bypass it for domain operations.
- External IDs are not primary keys.
- Imports are staged before commit.
- Imports are idempotent.
- Low-confidence matching is never silently accepted.
- Raw import payloads are never logged.
- The app runs without Redis and without proprietary hosting.
- Users can export their data.

## License

The specification recommends AGPL-3.0 for deliberate review. A final license file should be added before public release.
