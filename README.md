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

## Prerequisites

- Node.js 22 or newer.
- Corepack, which installs the repository's pinned pnpm version.
- Docker with Docker Compose for PostgreSQL or the full container stack.

Enable pnpm once if it is not already available:

```bash
corepack enable
```

## Local Development

Run the applications on the host and PostgreSQL in Docker:

```bash
cp .env.development.example .env
# Set CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY in .env
pnpm install
docker compose up -d postgres
pnpm db:migrate
pnpm dev
```

Open the web app at the URL printed by React Router, normally
`http://localhost:3000`. If that port is occupied, the development server uses
the next available port. The API is available at `http://localhost:4000`; its
readiness endpoint is `http://localhost:4000/health/ready`.

Restart `pnpm dev` after changing Clerk keys. Both the web server and API must
load the same publishable/secret key pair. See
[Environment Configuration](docs/configuration/environment.md#clerk-401-after-sign-in)
if sign-in succeeds but the dashboard request returns `401`.

To populate the database with development users, series, episodes, movie
metrics, and ratings after migrating, run:

```bash
pnpm db:seed
```

The seed command replaces data in the seeded tables and is intended only for
development databases.

After signing in, the application provides catalogue search, media and season
details, watch tracking, statuses, watchlist, ratings, library, up-next, history,
TV Time import review, and JSON data export. Set `TMDB_API_TOKEN` to a TMDb API
Read Access Token to supplement the local catalogue during search.

## Docker Compose

Run the complete self-hosted topology with:

```bash
cp .env.example .env
# Set CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY in .env
docker compose up -d --build
docker compose ps
```

The one-shot `migrate` service applies the schema before the API and worker
start. Open the proxied application at `http://localhost:8080`, or access the
web and API services directly at `http://localhost:3000` and
`http://localhost:4000`.

The Clerk publishable and secret keys are required for web and API startup. The
webhook signing secret is optional locally, but account-deletion cleanup remains
disabled until it is configured. Database and worker commands retain local
defaults. Environment variables are validated per service at startup. See
[Environment Configuration](docs/configuration/environment.md) for Clerk CLI
setup, Dashboard setup, defaults, and production requirements. See
[Migrations](docs/operations/migrations.md) and
[Self-Hosting](docs/operations/self-hosting.md) for operational commands.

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

## Operations

See the runbooks for [background jobs](docs/operations/worker.md),
[backup and restore](docs/operations/backups.md), and
[releases](docs/operations/releases.md).

## License

License selection remains pending. The technical specification recommends
AGPL-3.0, but the final legal choice must be made before the first public
release. See [LICENSE](LICENSE).
