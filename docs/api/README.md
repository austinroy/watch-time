# API

The public API is versioned under `/v1`.

Initial scaffold endpoints:

- `GET /health/live`
- `GET /health/ready`
- `GET /v1/openapi.json`
- `GET /v1/me`

`/v1/me` requires a verified Clerk bearer session token. The web app must call it through `packages/api-client`; it must not read user/session tables directly.

The API should return direct JSON resources for single objects, cursor envelopes for collections, and the shared error envelope from `packages/contracts`.


Guest mode is implemented by the web application. The API does not infer guest
or single-user access from environment variables; protected endpoints still
require a valid session.


`POST /v1/webhooks/clerk` receives signature-verified Clerk lifecycle events.
The `user.deleted` event deletes the mapped local user and all cascading
user-owned data.
