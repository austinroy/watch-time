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

Migration execution is not automated yet. Before public self-hosting, add a guarded one-shot migration command so multiple API or worker replicas cannot race schema changes.
