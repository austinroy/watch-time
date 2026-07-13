# Scripts

- `./scripts/backup [destination]` creates a checksummed PostgreSQL and app-data backup.
- `ALLOW_RESTORE=1 ./scripts/restore <backup>` verifies and restores both data stores.

Future operational scripts belong here, including:

- backup;
- restore;
- migration checks;
- OpenAPI client generation;
- import fixture generation.
