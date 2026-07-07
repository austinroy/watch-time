# API

The public API is versioned under `/v1`.

Initial scaffold endpoints:

- `GET /health/live`
- `GET /health/ready`
- `GET /v1/openapi.json`
- `GET /v1/me`

The API should return direct JSON resources for single objects, cursor envelopes for collections, and the shared error envelope from `packages/contracts`.
