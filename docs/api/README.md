# API

The public API is versioned under `/v1`.

Initial scaffold endpoints:

- `GET /health/live`
- `GET /health/ready`
- `GET /v1/openapi.json`
- `POST /v1/auth/register`
- `POST /v1/auth/login`
- `POST /v1/auth/logout`
- `GET /v1/me`

`/v1/me` is session-authenticated through the `wt_session` HttpOnly cookie. The web app must call it through `packages/api-client`; it must not read user/session tables directly.

The API should return direct JSON resources for single objects, cursor envelopes for collections, and the shared error envelope from `packages/contracts`.


Guest mode is implemented by the web application. The API does not infer guest
or single-user access from environment variables; protected endpoints still
require a valid session.
