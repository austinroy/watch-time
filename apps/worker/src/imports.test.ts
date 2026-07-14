import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDatabase } from "@watch-time/database";
import { handleImportJob, matchReasons } from "./imports.js";

const database = createDatabase({ databaseUrl: process.env.DATABASE_URL ?? "postgresql://watch_time:watch_time@localhost:5432/watch_time" });
const ids = {
  user: "10000000-0000-4000-8000-000000000001",
  media: "10000000-0000-4000-8000-000000000002",
  season: "10000000-0000-4000-8000-000000000003",
  episode: "10000000-0000-4000-8000-000000000004",
  import: "10000000-0000-4000-8000-000000000005"
};

beforeAll(async () => {
  await cleanup();
  await database.pool.query(`insert into users(id,email,display_name) values($1,'worker-import@test.invalid','Worker Import Test')`, [ids.user]);
  await database.pool.query(`insert into media(id,media_type,title) values($1,'series','Example Show')`, [ids.media]);
  await database.pool.query(`insert into series(media_id) values($1)`, [ids.media]);
  await database.pool.query(`insert into seasons(id,series_id,season_number) values($1,$2,1)`, [ids.season, ids.media]);
  await database.pool.query(`insert into episodes(id,season_id,episode_number,title) values($1,$2,1,'Pilot')`, [ids.episode, ids.season]);
});

afterAll(async () => { await cleanup(); await database.close(); });

describe("worker-driven imports", () => {
  it("matches episode structure and commits duplicate watch data idempotently", async () => {
    await database.pool.query(`insert into import_jobs(id,user_id,filename,status,total_records) values($1,$2,'tvtime.json','created',1)`, [ids.import, ids.user]);
    await database.pool.query(
      `insert into import_records(id,import_job_id,fingerprint,source_record_type,media_type,title,season_number,episode_number,watched_at,normalized_payload)
       values('10000000-0000-4000-8000-000000000006',$1,'test-fingerprint','watch','episode','Example Show',1,1,'2026-07-01T12:00:00Z','{}')`,
      [ids.import]
    );
    const normalizeId = await database.jobs.enqueue({
      type: "import.match",
      payload: { test: "worker-import", importId: ids.import }
    });
    const normalizeJob = await database.jobs.claim("test-worker-import");
    expect(normalizeJob?.id).toBe(normalizeId);
    await handleImportJob(database, normalizeJob!);

    const staged = await database.pool.query(
      `select j.status,r.status as record_status,r.resolved_entity_id,c.score
       from import_jobs j join import_records r on r.import_job_id=j.id join import_candidates c on c.import_record_id=r.id where j.id=$1`,
      [ids.import]
    );
    expect(staged.rows[0]).toMatchObject({ status: "ready_to_commit", record_status: "matched", resolved_entity_id: ids.episode, score: 100 });

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const id = await database.jobs.enqueue({ type: "import.commit", payload: { test: "worker-import", importId: ids.import, userId: ids.user } });
      const job = await database.jobs.claim(`test-worker-commit-${attempt}`);
      expect(job?.id).toBe(id);
      await handleImportJob(database, job!);
      await database.jobs.complete(id);
    }
    const watches = await database.pool.query(`select count(*)::int as count from watch_events where import_job_id=$1`, [ids.import]);
    expect(watches.rows[0]?.count).toBe(1);
  });

  it("requires review when only episode structure matches", () => {
    const reasons = matchReasons(
      { id: "record", mediaType: "episode", title: "Different Show", seasonNumber: 1, episodeNumber: 1 },
      { entityType: "episode", entityId: ids.episode, title: "Example Show", seasonNumber: 1, episodeNumber: 1 }
    );
    expect(reasons.reduce((sum, reason) => sum + reason.points, 0)).toBe(35);
  });
});

async function cleanup() {
  await database.pool.query(`delete from jobs where payload->>'test'='worker-import'`);
  await database.pool.query(`delete from users where id=$1`, [ids.user]);
  await database.pool.query(`delete from media where id=$1`, [ids.media]);
}
