# API

The public API is versioned under `/v1`.

Implemented endpoint groups:

- `GET /health/live`
- `GET /health/ready`
- `GET /metrics`
- `GET /v1/openapi.json`
- `GET /v1/me`
- catalogue search and media/series/season reads;
- library, up-next, history, and statistics;
- movie and episode watch events;
- media state, watchlist, and ratings;
- import staging, issue review, bulk skip, commit, reports, and deletion;
- portable user exports and account deletion.

User-owned endpoints require a verified Clerk bearer session token. The web app
calls them through `packages/api-client`; it does not read application tables
directly. Catalogue search is public, while media detail responses that include
personal state require authentication.

The API returns direct JSON resources for single objects, `{ items: [...] }`
envelopes for current collection endpoints, and the shared error envelope from
`packages/contracts`. `GET /v1/openapi.json` lists the implemented paths.


Guest mode is implemented by the web application. The API does not infer guest
or single-user access from environment variables; protected endpoints still
require a valid session.


`POST /v1/webhooks/clerk` receives signature-verified Clerk lifecycle events.
It returns `503 WEBHOOK_NOT_CONFIGURED` when
`CLERK_WEBHOOK_SIGNING_SECRET` is unset.
The `user.deleted` event deletes the mapped local user and all cascading
user-owned data.

`/health/ready` verifies PostgreSQL connectivity. `/metrics` exposes
Prometheus text metrics for HTTP traffic, active jobs, and database pool usage.
