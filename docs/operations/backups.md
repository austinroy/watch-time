# Backup and Restore

Watch Time backups contain a PostgreSQL custom-format dump and the `app_data`
volume. Create both while the stack is running:

```bash
./scripts/backup
./scripts/backup /secure/path/watch-time-backup
```

Each backup includes `SHA256SUMS`. Copy the directory to storage outside the
Docker host and test restores regularly. A backup left only on the application
host does not protect against host loss.

Restore is destructive and requires an explicit confirmation variable:

```bash
docker compose stop api worker web
ALLOW_RESTORE=1 ./scripts/restore backups/20260713T120000Z
docker compose up -d --build
```

The restore script verifies checksums, recreates the database, restores the
logical dump, and replaces `app_data`. Restore with the same or a newer Watch
Time version, then allow the one-shot migration service to apply newer schema
changes. Never restore an untrusted archive.

Recommended schedule:

- daily database and app-storage backup;
- retain at least seven daily and four weekly copies;
- encrypt off-host copies;
- perform a quarterly restore drill;
- back up immediately before upgrades.
