import { classifyMatch, normalizeTitle, scoreMatch, type MatchReason } from "@watch-time/domain";
import type { Database } from "@watch-time/database";
import { randomUUID } from "node:crypto";

type ImportJob = { id: string; type: string; payload: unknown };
type MatchRecord = { id: string; mediaType: "movie" | "series" | "episode"; title: string; seasonNumber?: number; episodeNumber?: number; sourceEntityId?: string };
type Candidate = { entityType: "movie" | "series" | "episode"; entityId: string; title: string; seasonNumber?: number; episodeNumber?: number };

export async function handleImportJob(database: Database, job: ImportJob): Promise<void> {
  const payload = job.payload as Record<string, unknown>;
  const importId = String(payload.importId ?? "");
  if (!importId) throw new Error("Import jobs require importId.");

  try {
    if (job.type === "import.match") {
      await matchImport(database, job.id, importId);
      return;
    }
    if (job.type === "import.commit") {
      await commitImport(database, job.id, importId, String(payload.userId ?? ""));
      return;
    }
    throw new Error(`Unsupported import job type: ${job.type}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Import processing failed.";
    await database.pool.query(
      `update import_jobs set status='failed',error_message=$2,updated_at=now() where id=$1`,
      [importId, message.slice(0, 2000)]
    );
    throw error;
  }
}

async function matchImport(database: Database, jobId: string, importId: string) {
  const records = await database.pool.query<MatchRecord>(
    `select id,media_type as "mediaType",title,season_number as "seasonNumber",episode_number as "episodeNumber",
            coalesce(normalized_payload->>'id',normalized_payload->>'sourceEntityId') as "sourceEntityId"
     from import_records where import_job_id=$1 order by created_at`,
    [importId]
  );
  await database.pool.query(`update import_jobs set status='matching',updated_at=now() where id=$1`, [importId]);
  await database.jobs.progress(jobId, "matching", 0, records.rowCount ?? 0);

  for (let index = 0; index < records.rows.length; index += 1) {
    const record = records.rows[index]!;
    const candidates = await findCandidates(database, record);
    for (const candidate of candidates) {
      const reasons = matchReasons(record, candidate);
      const score = scoreMatch(reasons);
      if (score < 30) continue;
      await database.pool.query(
        `insert into import_candidates(id,import_record_id,entity_type,entity_id,score,reasons) values($1,$2,$3,$4,$5,$6)`,
        [randomUUID(), record.id, candidate.entityType, candidate.entityId, score, JSON.stringify(reasons)]
      );
    }
    const best = candidates
      .map((candidate) => ({ candidate, score: scoreMatch(matchReasons(record, candidate)) }))
      .sort((left, right) => right.score - left.score)[0];
    if (best && classifyMatch(best.score) === "automatic") {
      await database.pool.query(
        `update import_records set status='matched',resolved_entity_type=$2,resolved_entity_id=$3,resolution='automatic',updated_at=now() where id=$1`,
        [record.id, best.candidate.entityType, best.candidate.entityId]
      );
    }
    await database.jobs.progress(jobId, "matching", index + 1, records.rows.length);
  }

  await database.pool.query(
    `update import_jobs set status=case when exists(select 1 from import_records where import_job_id=$1 and status='unresolved') then 'review_required' else 'ready_to_commit' end,
       matched_records=(select count(*) from import_records where import_job_id=$1 and status='matched'),updated_at=now() where id=$1`,
    [importId]
  );
}

async function findCandidates(database: Database, record: MatchRecord): Promise<Candidate[]> {
  if (record.sourceEntityId) {
    const external = await database.pool.query<Candidate>(
      `select case when x.entity_type='media' then m.media_type else x.entity_type end as "entityType",x.entity_id as "entityId",coalesce(m.title,e.title) as title
       from external_ids x left join media m on x.entity_type='media' and m.id=x.entity_id
       left join episodes e on x.entity_type='episode' and e.id=x.entity_id
       where x.source='tvtime' and x.external_id=$1 limit 1`,
      [record.sourceEntityId]
    );
    if (external.rows[0]) return external.rows;
  }
  if (record.mediaType === "episode" && record.seasonNumber != null && record.episodeNumber != null) {
    const result = await database.pool.query<Candidate>(
      `select 'episode' as "entityType",e.id as "entityId",m.title,s.season_number as "seasonNumber",e.episode_number as "episodeNumber"
       from episodes e join seasons s on s.id=e.season_id join media m on m.id=s.series_id
       where s.season_number=$1 and e.episode_number=$2
       order by case when lower(m.title)=lower($3) then 0 else 1 end,m.title limit 10`,
      [record.seasonNumber, record.episodeNumber, record.title]
    );
    return result.rows;
  }
  const mediaType = record.mediaType === "movie" ? "movie" : "series";
  const result = await database.pool.query<Candidate>(
    `select media_type as "entityType",id as "entityId",title from media
     where media_type=$1 and (lower(title)=lower($2) or lower(coalesce(original_title,''))=lower($2) or title ilike $3)
     order by case when lower(title)=lower($2) then 0 else 1 end,title limit 10`,
    [mediaType, record.title, `%${record.title}%`]
  );
  return result.rows;
}

export function matchReasons(record: MatchRecord, candidate: Candidate): MatchReason[] {
  const reasons: MatchReason[] = [{ code: "same_media_type", points: 10 }];
  if (normalizeTitle(record.title) === normalizeTitle(candidate.title)) reasons.push({ code: "exact_normalized_title", points: 65 });
  if (record.mediaType === "episode" && record.seasonNumber === candidate.seasonNumber && record.episodeNumber === candidate.episodeNumber) {
    reasons.push({ code: "compatible_episode_structure", points: 25 });
  }
  return reasons;
}

async function commitImport(database: Database, jobId: string, importId: string, userId: string) {
  if (!userId) throw new Error("Import commit jobs require userId.");
  await database.jobs.progress(jobId, "committing", 0, 1);
  const client = await database.pool.connect();
  try {
    await client.query("begin");
    const result = await client.query(
      `insert into watch_events(id,user_id,entity_type,entity_id,watched_at,source,import_job_id,import_fingerprint)
       select gen_random_uuid(),$1,r.resolved_entity_type,r.resolved_entity_id,coalesce(r.watched_at,now()),'import',$2,r.fingerprint
       from import_records r join import_jobs j on j.id=r.import_job_id
       where j.id=$2 and j.user_id=$1 and r.status='matched' and r.resolved_entity_type in ('movie','episode') and r.resolved_entity_id is not null
       on conflict(user_id,import_fingerprint) where import_fingerprint is not null do nothing returning id`,
      [userId, importId]
    );
    await client.query(
      `update import_jobs set status='completed',imported_records=(select count(*) from watch_events where import_job_id=$1),updated_at=now() where id=$1 and user_id=$2`,
      [importId, userId]
    );
    await client.query("commit");
    await database.jobs.progress(jobId, "committing", result.rowCount ?? 0, result.rowCount ?? 0);
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}
