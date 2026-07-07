# Self-Hosting

Copy the environment template and start the stack:

```bash
cp .env.example .env
docker compose up -d
```

Configuration is validated at startup. See `docs/configuration/environment.md` for every required variable and production-specific secret checks.

Persistent data lives in:

- `postgres_data`: PostgreSQL data.
- `app_data`: local uploads, staged imports, and generated exports.

Before public release, this document should include backup, restore, upgrade, and migration procedures.
