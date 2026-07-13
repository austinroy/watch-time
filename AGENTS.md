# Agent Guide

This repository follows the Open-Source Media Tracker technical specification.

## Core Rules

1. The Fastify API is the canonical boundary for domain operations.
2. The web app may use React Router loaders/actions, but it must call `packages/api-client` rather than accessing the database directly.
3. Keep pure rules in `packages/domain`.
4. Keep transport schemas in `packages/contracts`; do not add database code there.
5. Keep Drizzle schema, migrations, repositories, and transaction helpers in `packages/database`.
6. Stage imports before commit, preserve ambiguous records for review, and make commits idempotent.
7. Never log passwords, tokens, session secrets, raw TV Time payloads, or uploaded archives.
8. Preserve self-hosting: no Redis, proprietary cloud service, or external search cluster is required for MVP.

## Bootstrap Commands

```bash
pnpm install
pnpm typecheck
pnpm test
pnpm build
docker compose up -d
```

## Before Committing

Run the normal verification commands and React Doctor before creating a commit:

```bash
pnpm typecheck
pnpm test
pnpm build
```

Use the `react-doctor` skill to review React code health whenever a change touches `apps/web`, `packages/ui`, React Router routes, loaders/actions, forms, or client-facing UI behavior. Address any actionable React Doctor findings before committing.

## Implementation Order

Start with the architecture spike:

- monorepo wiring;
- Fastify health and versioned API;
- React Router shell that calls the API client;
- database schema and first migration;
- auth/session skeleton;
- one authenticated loader and one mutation.
