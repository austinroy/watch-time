import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createDatabase } from "./index.js";

const database = createDatabase({ databaseUrl: process.env.DATABASE_URL ?? "postgresql://watch_time:watch_time@localhost:5432/watch_time" });

beforeEach(async () => { await database.pool.query(`delete from jobs where locked_by like 'test-worker%' or payload->>'test'='true'`); });
afterAll(async () => { await database.pool.query(`delete from jobs where locked_by like 'test-worker%' or payload->>'test'='true'`); await database.close(); });

describe("PostgreSQL job queue", () => {
  it("claims a queued job once and records progress", async () => {
    const id = await database.jobs.enqueue({ type: "maintenance.cleanup", payload: { test: "true" } });
    const claimed = await database.jobs.claim("test-worker-1");
    expect(claimed).toMatchObject({ id, status: "running", attempts: 1 });
    expect(await database.jobs.claim("test-worker-2")).toBeNull();
    await database.jobs.progress(id, "cleanup", 1, 2);
    await database.jobs.complete(id);
    const result = await database.pool.query(`select status,phase,processed_items from jobs where id=$1`, [id]);
    expect(result.rows[0]).toMatchObject({ status: "completed", phase: "cleanup", processed_items: 1 });
  });

  it("requeues failures until maximum attempts are exhausted", async () => {
    const id = await database.jobs.enqueue({ type: "maintenance.cleanup", payload: { test: "true" }, maxAttempts: 2 });
    await database.jobs.claim("test-worker-1"); await database.jobs.fail(id, "first failure");
    await database.pool.query(`update jobs set run_at=now() where id=$1`, [id]);
    await database.jobs.claim("test-worker-2"); await database.jobs.fail(id, "second failure");
    const result = await database.pool.query(`select status,attempts,last_error from jobs where id=$1`, [id]);
    expect(result.rows[0]).toMatchObject({ status: "failed", attempts: 2, last_error: "second failure" });
  });
});
