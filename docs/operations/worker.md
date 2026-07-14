# Background Worker

The worker claims jobs from PostgreSQL with `FOR UPDATE SKIP LOCKED`, so multiple
workers can safely share one queue without Redis. Concurrency is bounded by
`WORKER_CONCURRENCY`.

Supported job types include `import.match`, `import.commit`,
`metadata.refresh`, `user.export`, and `maintenance.cleanup`. Import matching
persists scored candidates; commits create watch events transactionally with
duplicate-safe fingerprints. Jobs store attempts, maximum attempts, timeout, phase,
processed/total items, lease owner, and the last error. Failures retry with
exponential delay; exhausted jobs remain `failed` for inspection. Startup
recovers expired leases.

```bash
pnpm --filter @watch-time/worker dev
docker compose logs -f worker
```

Shutdown stops new claims, waits up to `WORKER_SHUTDOWN_TIMEOUT_MS` for active
jobs, then closes PostgreSQL. Job payloads must contain identifiers and options,
not raw archives or complete private payloads.
