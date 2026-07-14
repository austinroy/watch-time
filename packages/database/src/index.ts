import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema.js";

export type DatabaseConfig = {
  databaseUrl: string;
};

export type Database = ReturnType<typeof createDatabase>;

export type UserRecord = {
  id: string;
  email: string | null;
  username: string | null;
  displayName: string;
  role: string;
  status: string;
};

export function createDatabase(config: DatabaseConfig) {
  const pool = new Pool({ connectionString: config.databaseUrl });
  const orm = drizzle(pool, { schema });

  return {
    pool,
    orm,
    close: () => pool.end(),
    users: {
      async findByIdentity(provider: string, providerSubject: string): Promise<UserRecord | null> {
        const result = await pool.query<UserRecord>(
          `select users.id, users.email, users.username, users.display_name as "displayName",
                  users.role, users.status
           from auth_identities
           inner join users on users.id = auth_identities.user_id
           where auth_identities.provider = $1 and auth_identities.provider_subject = $2
           limit 1`,
          [provider, providerSubject]
        );

        return result.rows[0] ?? null;
      },

      async createForIdentity(input: {
        id: string;
        identityId: string;
        provider: string;
        providerSubject: string;
        email: string | null;
        username?: string | null;
        displayName: string;
      }): Promise<UserRecord> {
        const client = await pool.connect();
        try {
          await client.query("begin");
          const result = await client.query<UserRecord>(
            `insert into users (id, email, username, display_name)
             values ($1, $2, $3, $4)
             returning id, email, username, display_name as "displayName", role, status`,
            [input.id, input.email?.toLowerCase() ?? null, input.username?.toLowerCase() ?? null, input.displayName]
          );
          await client.query(
            `insert into auth_identities (id, user_id, provider, provider_subject)
             values ($1, $2, $3, $4)`,
            [input.identityId, input.id, input.provider, input.providerSubject]
          );
          await client.query("commit");
          return result.rows[0]!;
        } catch (error) {
          await client.query("rollback");
          throw error;
        } finally {
          client.release();
        }
      },

      async deleteByIdentity(provider: string, providerSubject: string): Promise<boolean> {
        const result = await pool.query(
          `delete from users
           using auth_identities
           where users.id = auth_identities.user_id
             and auth_identities.provider = $1
             and auth_identities.provider_subject = $2`,
          [provider, providerSubject]
        );

        return (result.rowCount ?? 0) > 0;
      }
    },
    catalogue: {
      async search(query: string, limit = 24) {
        const result = await pool.query(
          `select id, media_type as "mediaType", title, overview, release_year as "releaseYear",
                  poster_path as "posterPath"
           from media
           where title ilike $1 or original_title ilike $1
           order by similarity(title, $2) desc nulls last, title
           limit $3`,
          [`%${query}%`, query, limit]
        ).catch(() => pool.query(
          `select id, media_type as "mediaType", title, overview, release_year as "releaseYear",
                  poster_path as "posterPath"
           from media where title ilike $1 or original_title ilike $1 order by title limit $2`,
          [`%${query}%`, limit]
        ));
        return result.rows;
      },
      async getMedia(mediaId: string, userId?: string) {
        const result = await pool.query(
          `select m.id, m.media_type as "mediaType", m.title, m.original_title as "originalTitle",
                  m.overview, m.release_year as "releaseYear", m.poster_path as "posterPath",
                  m.backdrop_path as "backdropPath", m.runtime_minutes as "runtimeMinutes",
                  ums.status, r.rating, (w.user_id is not null) as "inWatchlist"
           from media m
           left join user_media_state ums on ums.media_id = m.id and ums.user_id = $2
           left join ratings r on r.media_id = m.id and r.user_id = $2
           left join watchlist_entries w on w.media_id = m.id and w.user_id = $2
           where m.id = $1`,
          [mediaId, userId ?? null]
        );
        return result.rows[0] ?? null;
      },
      async getSeries(seriesId: string) {
        const mediaResult = await pool.query(
          `select m.id, m.media_type as "mediaType", m.title, m.overview,
                  m.release_year as "releaseYear", m.poster_path as "posterPath",
                  s.status, s.first_air_date as "firstAirDate", s.last_air_date as "lastAirDate"
           from media m join series s on s.media_id = m.id where m.id = $1`, [seriesId]
        );
        if (!mediaResult.rows[0]) return null;
        const seasonsResult = await pool.query(
          `select s.id, s.season_number as "seasonNumber", s.title, s.overview, s.air_date as "airDate",
                  count(e.id)::int as "episodeCount"
           from seasons s left join episodes e on e.season_id = s.id
           where s.series_id = $1 group by s.id order by s.season_number`, [seriesId]
        );
        return { ...mediaResult.rows[0], seasons: seasonsResult.rows };
      },
      async getSeason(seasonId: string, userId?: string) {
        const seasonResult = await pool.query(
          `select s.id, s.series_id as "seriesId", s.season_number as "seasonNumber", s.title, s.overview
           from seasons s where s.id = $1`, [seasonId]
        );
        if (!seasonResult.rows[0]) return null;
        const episodesResult = await pool.query(
          `select e.id, e.episode_number as "episodeNumber", e.title, e.overview,
                  e.air_date as "airDate", e.runtime_minutes as "runtimeMinutes",
                  count(we.id)::int as "watchCount"
           from episodes e left join watch_events we on we.entity_type = 'episode'
             and we.entity_id = e.id and we.user_id = $2
           where e.season_id = $1 group by e.id order by e.episode_number`, [seasonId, userId ?? null]
        );
        return { ...seasonResult.rows[0], episodes: episodesResult.rows };
      }
    },
    tracking: {
      async upNext(userId: string) {
        const result = await pool.query(
          `with series_activity as (
             select s.series_id, max(we.watched_at) as last_watched_at
             from watch_events we
             join episodes watched_episode on watched_episode.id=we.entity_id and we.entity_type='episode'
             join seasons s on s.id=watched_episode.season_id
             where we.user_id=$1
             group by s.series_id
           ), next_episodes as (
             select distinct on (season.series_id)
                    media.id as "seriesId", media.title as "seriesTitle", media.poster_path as "posterPath",
                    episode.id as "episodeId", episode.title as "episodeTitle",
                    season.id as "seasonId", season.season_number as "seasonNumber",
                    episode.episode_number as "episodeNumber", episode.air_date as "airDate",
                    episode.overview, activity.last_watched_at as "lastWatchedAt"
             from series_activity activity
             join media on media.id=activity.series_id
             join seasons season on season.series_id=activity.series_id
             join episodes episode on episode.season_id=season.id
             where (episode.air_date is null or episode.air_date<=current_date)
               and not exists (
                 select 1 from watch_events watched
                 where watched.user_id=$1 and watched.entity_type='episode' and watched.entity_id=episode.id
               )
             order by season.series_id, season.season_number, episode.episode_number
           )
           select * from next_episodes order by "lastWatchedAt" desc nulls last, "seriesTitle"`,
          [userId]
        );
        return result.rows;
      },
      async library(userId: string) {
        const result = await pool.query(
          `select m.id, m.media_type as "mediaType", m.title, m.overview,
                  m.release_year as "releaseYear", m.poster_path as "posterPath",
                  ums.status, r.rating, (w.user_id is not null) as "inWatchlist",
                  count(we.id)::int as "watchedCount"
           from media m
           left join user_media_state ums on ums.media_id=m.id and ums.user_id=$1
           left join ratings r on r.media_id=m.id and r.user_id=$1
           left join watchlist_entries w on w.media_id=m.id and w.user_id=$1
           left join watch_events we on we.user_id=$1 and
             ((we.entity_type='movie' and we.entity_id=m.id) or (m.media_type='series' and we.entity_id in
               (select e.id from episodes e join seasons s on s.id=e.season_id where s.series_id=m.id)))
           where ums.user_id is not null or r.user_id is not null or w.user_id is not null or we.id is not null
           group by m.id, ums.status, r.rating, w.user_id order by max(coalesce(we.watched_at, ums.updated_at, w.created_at)) desc`, [userId]
        );
        return result.rows;
      },
      async history(userId: string, limit = 100) {
        const result = await pool.query(
          `select we.id, we.entity_type as "entityType", we.entity_id as "entityId",
                  we.watched_at as "watchedAt", coalesce(m.title, e.title) as title
           from watch_events we
           left join media m on we.entity_type='movie' and m.id=we.entity_id
           left join episodes e on we.entity_type='episode' and e.id=we.entity_id
           where we.user_id=$1 order by we.watched_at desc limit $2`, [userId, limit]
        );
        return result.rows;
      },
      async stats(userId: string) {
        const result = await pool.query(
          `select count(distinct case when we.entity_type='movie' then we.entity_id else s.series_id end)::int as "mediaCount",
                  count(we.id)::int as "watchCount",
                  coalesce(sum(case when we.entity_type='movie' then m.runtime_minutes else e.runtime_minutes end),0)::int as "minutesWatched"
           from watch_events we
           left join media m on we.entity_type='movie' and m.id=we.entity_id
           left join episodes e on we.entity_type='episode' and e.id=we.entity_id
           left join seasons s on s.id=e.season_id where we.user_id=$1`, [userId]
        );
        return result.rows[0];
      },
      async addWatch(userId: string, entityType: "movie" | "episode", entityId: string, watchedAt: string) {
        const id = crypto.randomUUID();
        const result = await pool.query(
          `insert into watch_events(id,user_id,entity_type,entity_id,watched_at)
           values($1,$2,$3,$4,$5) returning id, entity_type as "entityType", entity_id as "entityId", watched_at as "watchedAt"`,
          [id, userId, entityType, entityId, watchedAt]
        );
        return result.rows[0];
      },
      async deleteWatch(userId: string, watchEventId: string) {
        return (await pool.query(`delete from watch_events where id=$1 and user_id=$2`, [watchEventId, userId])).rowCount === 1;
      },
      async setState(userId: string, mediaId: string, status: string | null) {
        if (!status) return (await pool.query(`delete from user_media_state where user_id=$1 and media_id=$2`, [userId, mediaId])).rowCount === 1;
        await pool.query(
          `insert into user_media_state(user_id,media_id,status) values($1,$2,$3)
           on conflict(user_id,media_id) do update set status=excluded.status, updated_at=now()`, [userId, mediaId, status]
        );
        return true;
      },
      async setWatchlist(userId: string, mediaId: string, enabled: boolean) {
        if (!enabled) return (await pool.query(`delete from watchlist_entries where user_id=$1 and media_id=$2`, [userId, mediaId])).rowCount === 1;
        await pool.query(`insert into watchlist_entries(user_id,media_id) values($1,$2) on conflict do nothing`, [userId, mediaId]);
        return true;
      },
      async setRating(userId: string, mediaId: string, rating: number | null) {
        if (rating == null) return (await pool.query(`delete from ratings where user_id=$1 and media_id=$2`, [userId, mediaId])).rowCount === 1;
        await pool.query(
          `insert into ratings(user_id,media_id,rating) values($1,$2,$3)
           on conflict(user_id,media_id) do update set rating=excluded.rating, updated_at=now()`, [userId, mediaId, rating]
        );
        return true;
      }
    },
    jobs: {
      async enqueue(input: { type: string; payload: unknown; maxAttempts?: number; timeoutSeconds?: number; runAt?: Date }) {
        const id = crypto.randomUUID();
        await pool.query(
          `insert into jobs(id,type,payload,max_attempts,timeout_seconds,run_at) values($1,$2,$3,$4,$5,$6)`,
          [id,input.type,input.payload,input.maxAttempts??3,input.timeoutSeconds??300,input.runAt??new Date()]
        );
        return id;
      },
      async claim(workerId: string) {
        const result = await pool.query(
          `update jobs set status='running',attempts=attempts+1,locked_at=now(),locked_by=$1,updated_at=now()
           where id=(select id from jobs where status='queued' and run_at<=now() order by run_at,created_at for update skip locked limit 1)
           returning id,type,payload,status,attempts,max_attempts as "maxAttempts",timeout_seconds as "timeoutSeconds",phase,processed_items as "processedItems",total_items as "totalItems"`,
          [workerId]
        );
        return result.rows[0] ?? null;
      },
      async progress(id: string, phase: string, processedItems: number, totalItems: number) {
        await pool.query(`update jobs set phase=$2,processed_items=$3,total_items=$4,updated_at=now() where id=$1 and status='running'`, [id,phase,processedItems,totalItems]);
      },
      async complete(id: string) {
        await pool.query(`update jobs set status='completed',locked_at=null,locked_by=null,updated_at=now() where id=$1`, [id]);
      },
      async fail(id: string, error: string) {
        const result = await pool.query(`select attempts,max_attempts from jobs where id=$1`, [id]);
        const job = result.rows[0];
        if (!job) return;
        const retry = job.attempts < job.max_attempts;
        await pool.query(
          `update jobs set status=$2,last_error=$3,locked_at=null,locked_by=null,run_at=case when $2='queued' then now()+(interval '5 seconds'*power(2,attempts-1)) else run_at end,updated_at=now() where id=$1`,
          [id,retry?"queued":"failed",error.slice(0,2000)]
        );
      },
      async recoverStale() {
        const result = await pool.query(
          `update jobs set status=case when attempts<max_attempts then 'queued' else 'failed' end,locked_at=null,locked_by=null,last_error='Worker lease expired',updated_at=now()
           where status='running' and locked_at + (timeout_seconds * interval '1 second') < now()`
        );
        return result.rowCount ?? 0;
      }
    }
  };
}

export { schema };

export const databaseTables = [
  "users",
  "auth_identities",
  "media",
  "external_ids",
  "series",
  "seasons",
  "episodes",
  "watch_events",
  "user_media_state",
  "watchlist_entries",
  "ratings",
  "lists",
  "list_items",
  "import_jobs",
  "import_records",
  "import_candidates",
  "export_jobs",
  "jobs"
] as const;
