import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDatabase } from "./index.js";

const database = createDatabase({ databaseUrl: process.env.DATABASE_URL ?? "postgresql://watch_time:watch_time@localhost:5432/watch_time" });
const ids = Array.from({ length: 7 }, (_, index) => `20000000-0000-4000-8000-00000000000${index + 1}`);

beforeAll(async () => {
  await cleanup();
  await database.pool.query(`insert into users(id,email,display_name) values($1,'up-next@test.invalid','Up Next Test')`, [ids[0]]);
  await database.pool.query(`insert into media(id,media_type,title) values($1,'series','Ordered Show')`, [ids[1]]);
  await database.pool.query(`insert into series(media_id) values($1)`, [ids[1]]);
  await database.pool.query(`insert into seasons(id,series_id,season_number) values($1,$2,1),($3,$2,2)`, [ids[2], ids[1], ids[3]]);
  await database.pool.query(
    `insert into episodes(id,season_id,episode_number,title,air_date) values
     ($1,$4,1,'Pilot','2025-01-01'),($2,$4,2,'Second','2025-01-02'),($3,$5,1,'Future',current_date+1)`,
    [ids[4], ids[5], ids[6], ids[2], ids[3]]
  );
  await database.tracking.addWatch(ids[0]!, "episode", ids[4]!, "2026-07-01T12:00:00Z");
});

afterAll(async () => { await cleanup(); await database.close(); });

describe("up-next episode selection", () => {
  it("returns the earliest aired unwatched episode for an active series", async () => {
    expect(await database.tracking.upNext(ids[0]!)).toMatchObject([
      { seriesId: ids[1], episodeId: ids[5], seasonNumber: 1, episodeNumber: 2 }
    ]);
  });
});

async function cleanup() {
  await database.pool.query(`delete from users where id=$1`, [ids[0]]);
  await database.pool.query(`delete from media where id=$1`, [ids[1]]);
}
