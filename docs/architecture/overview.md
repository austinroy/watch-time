# Architecture Overview

Watch Time starts as a modular monolith with three deployable processes:

- React Router web application.
- Fastify public API.
- PostgreSQL-backed worker.

The web application is a client of the public API. Domain operations, authorization, persistence, import matching, and watch-state transitions belong behind the API boundary.

## Package Boundaries

- `contracts`: schemas and API metadata.
- `api-client`: typed access to `/v1`.
- `domain`: pure media tracking and import rules.
- `database`: Drizzle schema, migrations, repositories, and transactions.
- `importer-core`: provider-neutral import state and commit orchestration.
- `importer-tvtime`: TV Time-specific ZIP and JSON adaptation.
- `metadata`: provider interfaces and adapters.

## User Interface & Design
The user interface implements the **Obsidian Kinetic** styling. See [Design System](design-system.md) for theme specs, custom logo guidelines, layout structures, and accessibility details.
