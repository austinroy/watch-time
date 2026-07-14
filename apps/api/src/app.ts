import { createClerkClient, verifyToken } from "@clerk/backend";
import { verifyWebhook } from "@clerk/backend/webhooks";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import type { ApiConfig } from "@watch-time/config";
import { healthResponseSchema, openApiInfo } from "@watch-time/contracts";
import type { Database, UserRecord } from "@watch-time/database";
import { TmdbMetadataProvider } from "@watch-time/metadata";
import { createLogger } from "@watch-time/observability";
import Fastify, { type FastifyReply, type FastifyRequest } from "fastify";
import rawBody from "fastify-raw-body";
import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";

const clerkProvider = "clerk";

export function buildApp(config: ApiConfig, database: Database) {
  const app = Fastify({ logger: { level: config.LOG_LEVEL } });
  const clerk = createClerkClient({
    publishableKey: config.CLERK_PUBLISHABLE_KEY,
    secretKey: config.CLERK_SECRET_KEY
  });
  const metadata = config.TMDB_API_TOKEN ? new TmdbMetadataProvider(config.TMDB_API_TOKEN) : null;
  const logger = createLogger("api", config.LOG_LEVEL);
  const metrics = { requests: 0, errors: 0, durationMs: 0 };

  app.register(helmet);
  app.register(cors, { origin: config.APP_URL, credentials: true });
  app.register(rateLimit, { max: 300, timeWindow: "1 minute" });
  app.register(rawBody, { global: false, encoding: false, runFirst: true });
  app.addHook("onRequest", async (request) => { (request as FastifyRequest & { startedAt?: number }).startedAt = performance.now(); });
  app.addHook("onResponse", async (request, reply) => {
    const duration = performance.now() - ((request as FastifyRequest & { startedAt?: number }).startedAt ?? performance.now());
    metrics.requests += 1; metrics.durationMs += duration; if (reply.statusCode >= 400) metrics.errors += 1;
    logger.info("Request completed", { request_id: request.id, route: request.routeOptions.url, method: request.method, status_code: reply.statusCode, duration_ms: Math.round(duration) });
  });

  app.get("/health/live", async () =>
    healthResponseSchema.parse({ status: "ok", service: "api", version: "0.1.0" })
  );

  app.get("/health/ready", async (_request, reply) => {
    try { await database.pool.query("select 1"); return healthResponseSchema.parse({ status: "ok", service: "api", version: "0.1.0" }); }
    catch { return reply.code(503).send({ status: "unavailable", service: "api", dependency: "postgres" }); }
  });

  app.get("/metrics", async (_request, reply) => {
    const jobs = await database.pool.query(`select count(*)::int as active from jobs where status='running'`).catch(() => ({ rows: [{ active: 0 }] }));
    const average = metrics.requests ? metrics.durationMs / metrics.requests : 0;
    return reply.type("text/plain; version=0.0.4").send([
      "# HELP watch_time_http_requests_total HTTP requests processed.", "# TYPE watch_time_http_requests_total counter", `watch_time_http_requests_total ${metrics.requests}`,
      "# HELP watch_time_http_errors_total HTTP responses with status 4xx or 5xx.", "# TYPE watch_time_http_errors_total counter", `watch_time_http_errors_total ${metrics.errors}`,
      "# HELP watch_time_http_duration_ms_average Average request duration.", "# TYPE watch_time_http_duration_ms_average gauge", `watch_time_http_duration_ms_average ${average.toFixed(3)}`,
      "# HELP watch_time_jobs_active Jobs currently running.", "# TYPE watch_time_jobs_active gauge", `watch_time_jobs_active ${jobs.rows[0]?.active ?? 0}`,
      "# HELP watch_time_database_pool_connections PostgreSQL pool connections.", "# TYPE watch_time_database_pool_connections gauge", `watch_time_database_pool_connections{state=\"total\"} ${database.pool.totalCount}`,
      `watch_time_database_pool_connections{state=\"idle\"} ${database.pool.idleCount}`,
      `watch_time_database_pool_connections{state=\"waiting\"} ${database.pool.waitingCount}`
    ].join("\n")+"\n");
  });

  app.get("/v1/openapi.json", async () => openApiInfo);

  app.get("/v1/me", async (request, reply) => {
    const user = await requireCurrentUser(config, database, clerk, request, reply);
    if (!user) return;
    return publicUser(user);
  });

  app.get("/v1/search", async (request, reply) => {
    const query = z.object({ q: z.string().trim().min(1).max(200) }).safeParse(request.query);
    if (!query.success) return invalid(reply, "A non-empty q parameter is required.");
    let items = await database.catalogue.search(query.data.q);
    if (metadata) {
      try {
        const remote = await metadata.search({ query: query.data.q });
        for (const item of remote) {
          const existing = await database.pool.query(`select entity_id from external_ids where entity_type='media' and source='tmdb' and external_id=$1`, [item.externalId]);
          const id = existing.rows[0]?.entity_id ?? randomUUID();
          await database.pool.query(
            `insert into media(id,media_type,title,overview,release_year,original_language,poster_path,backdrop_path,metadata_status)
             values($1,$2,$3,$4,$5,$6,$7,$8,'complete') on conflict(id) do update set title=excluded.title,overview=excluded.overview,release_year=excluded.release_year,poster_path=excluded.poster_path,backdrop_path=excluded.backdrop_path,updated_at=now()`,
            [id,item.mediaType,item.title,item.overview,item.releaseYear ?? null,item.originalLanguage,item.posterPath,item.backdropPath]
          );
          await database.pool.query(`insert into external_ids(id,entity_type,entity_id,source,external_id) values($1,'media',$2,'tmdb',$3) on conflict(entity_type,source,external_id) do nothing`, [randomUUID(),id,item.externalId]);
          if (item.mediaType === "series") await database.pool.query(`insert into series(media_id) values($1) on conflict do nothing`, [id]);
        }
        items = await database.catalogue.search(query.data.q);
      } catch (error) {
        request.log.warn({ error }, "TMDb search failed; returning local catalogue results");
      }
    }
    return { items };
  });

  app.get("/v1/media/:mediaId", async (request, reply) => {
    const user = await requireCurrentUser(config, database, clerk, request, reply);
    if (!user) return;
    const { mediaId } = request.params as { mediaId: string };
    const item = await database.catalogue.getMedia(mediaId, user.id);
    return item ?? reply.code(404).send({ error: { code: "NOT_FOUND", message: "Media not found." } });
  });

  app.get("/v1/series/:seriesId", async (request, reply) => {
    const { seriesId } = request.params as { seriesId: string };
    let item = await database.catalogue.getSeries(seriesId);
    if (item && item.seasons.length === 0 && metadata) {
      await hydrateSeries(database, metadata, seriesId);
      item = await database.catalogue.getSeries(seriesId);
    }
    return item ?? reply.code(404).send({ error: { code: "NOT_FOUND", message: "Series not found." } });
  });

  app.get("/v1/series/:seriesId/seasons", async (request, reply) => {
    const { seriesId } = request.params as { seriesId: string };
    const item = await database.catalogue.getSeries(seriesId);
    return item ? { items: item.seasons } : reply.code(404).send({ error: { code: "NOT_FOUND", message: "Series not found." } });
  });

  app.delete("/v1/me", async (request, reply) => {
    const user = await requireCurrentUser(config, database, clerk, request, reply);
    if (!user) return;
    const token = readBearerToken(request)!;
    const claims = await verifyToken(token, { secretKey: config.CLERK_SECRET_KEY });
    await clerk.users.deleteUser(claims.sub);
    await database.users.deleteByIdentity(clerkProvider, claims.sub);
    return reply.code(204).send();
  });

  app.get("/v1/seasons/:seasonId", async (request, reply) => {
    const user = await requireCurrentUser(config, database, clerk, request, reply);
    if (!user) return;
    const { seasonId } = request.params as { seasonId: string };
    const item = await database.catalogue.getSeason(seasonId, user.id);
    return item ?? reply.code(404).send({ error: { code: "NOT_FOUND", message: "Season not found." } });
  });

  app.get("/v1/me/library", async (request, reply) => {
    const user = await requireCurrentUser(config, database, clerk, request, reply);
    if (!user) return;
    return { items: await database.tracking.library(user.id) };
  });

  app.get("/v1/me/up-next", async (request, reply) => {
    const user = await requireCurrentUser(config, database, clerk, request, reply);
    if (!user) return;
    return { items: await database.tracking.upNext(user.id) };
  });

  app.get("/v1/me/history", async (request, reply) => {
    const user = await requireCurrentUser(config, database, clerk, request, reply);
    if (!user) return;
    return { items: await database.tracking.history(user.id) };
  });

  app.get("/v1/me/stats", async (request, reply) => {
    const user = await requireCurrentUser(config, database, clerk, request, reply);
    if (!user) return;
    return database.tracking.stats(user.id);
  });

  const watchBody = z.object({ watchedAt: z.string().datetime().default(() => new Date().toISOString()) });
  app.post("/v1/episodes/:episodeId/watches", async (request, reply) => {
    const user = await requireCurrentUser(config, database, clerk, request, reply);
    if (!user) return;
    const parsed = watchBody.safeParse(request.body ?? {});
    if (!parsed.success) return invalid(reply, "watchedAt must be an ISO date-time.");
    const { episodeId } = request.params as { episodeId: string };
    return reply.code(201).send(await database.tracking.addWatch(user.id, "episode", episodeId, parsed.data.watchedAt));
  });

  app.post("/v1/movies/:movieId/watches", async (request, reply) => {
    const user = await requireCurrentUser(config, database, clerk, request, reply);
    if (!user) return;
    const parsed = watchBody.safeParse(request.body ?? {});
    if (!parsed.success) return invalid(reply, "watchedAt must be an ISO date-time.");
    const { movieId } = request.params as { movieId: string };
    return reply.code(201).send(await database.tracking.addWatch(user.id, "movie", movieId, parsed.data.watchedAt));
  });

  app.delete("/v1/watch-events/:watchEventId", async (request, reply) => {
    const user = await requireCurrentUser(config, database, clerk, request, reply);
    if (!user) return;
    const { watchEventId } = request.params as { watchEventId: string };
    await database.tracking.deleteWatch(user.id, watchEventId);
    return reply.code(204).send();
  });

  const stateBody = z.object({ status: z.enum(["plan_to_watch", "watching", "paused", "dropped", "completed"]) });
  app.put("/v1/media/:mediaId/state", async (request, reply) => {
    const user = await requireCurrentUser(config, database, clerk, request, reply);
    if (!user) return;
    const parsed = stateBody.safeParse(request.body);
    if (!parsed.success) return invalid(reply, "Invalid media status.");
    await database.tracking.setState(user.id, (request.params as { mediaId: string }).mediaId, parsed.data.status);
    return { status: parsed.data.status };
  });
  app.delete("/v1/media/:mediaId/state", async (request, reply) => mutateMediaFlag(request, reply, (u, m) => database.tracking.setState(u, m, null)));
  app.put("/v1/media/:mediaId/watchlist", async (request, reply) => mutateMediaFlag(request, reply, (u, m) => database.tracking.setWatchlist(u, m, true)));
  app.delete("/v1/media/:mediaId/watchlist", async (request, reply) => mutateMediaFlag(request, reply, (u, m) => database.tracking.setWatchlist(u, m, false)));

  const ratingBody = z.object({ rating: z.number().int().min(1).max(10) });
  app.put("/v1/media/:mediaId/rating", async (request, reply) => {
    const user = await requireCurrentUser(config, database, clerk, request, reply);
    if (!user) return;
    const parsed = ratingBody.safeParse(request.body);
    if (!parsed.success) return invalid(reply, "Rating must be an integer from 1 to 10.");
    await database.tracking.setRating(user.id, (request.params as { mediaId: string }).mediaId, parsed.data.rating);
    return { rating: parsed.data.rating };
  });
  app.delete("/v1/media/:mediaId/rating", async (request, reply) => mutateMediaFlag(request, reply, (u, m) => database.tracking.setRating(u, m, null)));

  async function mutateMediaFlag(
    request: FastifyRequest,
    reply: FastifyReply,
    mutation: (userId: string, mediaId: string) => Promise<boolean>
  ) {
    const user = await requireCurrentUser(config, database, clerk, request, reply);
    if (!user) return;
    await mutation(user.id, (request.params as { mediaId: string }).mediaId);
    return reply.code(204).send();
  }

  const importBody = z.object({
    filename: z.string().min(1),
    records: z.array(z.object({
      type: z.string().optional(), id: z.union([z.string(), z.number()]).optional(),
      title: z.string().min(1), season_number: z.coerce.number().optional(),
      episode_number: z.coerce.number().optional(), watched_at: z.string().optional()
    })).max(10000)
  });
  app.post("/v1/imports", async (request, reply) => {
    const user = await requireCurrentUser(config, database, clerk, request, reply);
    if (!user) return;
    const parsed = importBody.safeParse(request.body);
    if (!parsed.success) return invalid(reply, "Upload a parsed TV Time JSON records array.");
    const importId = randomUUID();
    const client = await database.pool.connect();
    try {
      await client.query("begin");
      await client.query(
        `insert into import_jobs(id,user_id,filename,status,total_records) values($1,$2,$3,'matching',$4)`,
        [importId, user.id, parsed.data.filename, parsed.data.records.length]
      );
      for (const record of parsed.data.records) {
        const fingerprint = createHash("sha256").update(JSON.stringify(record)).digest("hex");
        const mediaType = record.episode_number != null
          ? "episode"
          : record.type?.toLowerCase().includes("movie") ? "movie" : "series";
        await client.query(
          `insert into import_records(id,import_job_id,fingerprint,source_record_type,media_type,title,season_number,episode_number,watched_at,normalized_payload)
           values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) on conflict(import_job_id,fingerprint) do nothing`,
          [randomUUID(), importId, fingerprint, record.type ?? "watch", mediaType, record.title,
            record.season_number ?? null, record.episode_number ?? null, record.watched_at ?? null, record]
        );
      }
      await client.query(
        `insert into jobs(id,type,payload,max_attempts,timeout_seconds) values($1,'import.match',$2,3,900)`,
        [randomUUID(), { importId }]
      );
      await client.query("commit");
    } catch (error) {
      await client.query("rollback");
      throw error;
    } finally {
      client.release();
    }
    return reply.code(202).send({ id: importId, status: "matching" });
  });

  app.get("/v1/imports", async (request, reply) => {
    const user = await requireCurrentUser(config, database, clerk, request, reply); if (!user) return;
    const result = await database.pool.query(`select id,filename,status,total_records as "totalRecords",matched_records as "matchedRecords",imported_records as "importedRecords",created_at as "createdAt" from import_jobs where user_id=$1 order by created_at desc`, [user.id]);
    return { items: result.rows };
  });
  app.get("/v1/imports/:importId", async (request, reply) => importResource(request, reply, false));
  app.get("/v1/imports/:importId/records", async (request, reply) => importResource(request, reply, true));
  app.get("/v1/imports/:importId/issues", async (request, reply) => {
    const user = await requireCurrentUser(config, database, clerk, request, reply); if (!user) return;
    const { importId } = request.params as { importId: string };
    const result = await database.pool.query(
      `select r.*, coalesce(json_agg(json_build_object('entityType',c.entity_type,'entityId',c.entity_id,'title',coalesce(cm.title,ce.title),'score',c.score,'reasons',c.reasons) order by c.score desc) filter (where c.id is not null),'[]') as candidates
       from import_records r join import_jobs j on j.id=r.import_job_id
       left join import_candidates c on c.import_record_id=r.id
       left join media cm on c.entity_type in ('movie','series') and cm.id=c.entity_id
       left join episodes ce on c.entity_type='episode' and ce.id=c.entity_id
       where j.id=$1 and j.user_id=$2 and r.status='unresolved'
       group by r.id order by r.created_at`,
      [importId, user.id]
    );
    return { items: result.rows };
  });
  app.put("/v1/imports/:importId/records/:recordId/resolution", async (request, reply) => {
    const user = await requireCurrentUser(config, database, clerk, request, reply); if (!user) return;
    const body = z.object({ entityType: z.enum(["movie", "series", "episode"]), entityId: z.string().uuid() }).safeParse(request.body);
    if (!body.success) return invalid(reply, "A valid entity resolution is required.");
    const { importId, recordId } = request.params as { importId: string; recordId: string };
    const result = await database.pool.query(`update import_records r set status='matched',resolution='manual',resolved_entity_type=$1,resolved_entity_id=$2,updated_at=now() from import_jobs j where r.id=$3 and r.import_job_id=j.id and j.id=$4 and j.user_id=$5 returning r.id`, [body.data.entityType, body.data.entityId, recordId, importId, user.id]);
    return result.rows[0] ?? reply.code(404).send({ error: { code: "NOT_FOUND", message: "Import record not found." } });
  });
  app.post("/v1/imports/:importId/bulk-resolution", async (request, reply) => {
    const user = await requireCurrentUser(config, database, clerk, request, reply); if (!user) return;
    const parsed = z.object({ recordIds: z.array(z.string().uuid()).min(1), resolution: z.enum(["skip"]) }).safeParse(request.body);
    if (!parsed.success) return invalid(reply, "Bulk resolution requires recordIds and the skip resolution.");
    const { importId } = request.params as { importId: string };
    const result = await database.pool.query(
      `update import_records r set status='skipped',resolution='skip',updated_at=now() from import_jobs j
       where r.import_job_id=j.id and j.id=$1 and j.user_id=$2 and r.id=any($3::uuid[]) returning r.id`,
      [importId, user.id, parsed.data.recordIds]
    );
    return { resolvedRecords: result.rowCount ?? 0 };
  });
  app.post("/v1/imports/:importId/commit", async (request, reply) => {
    const user = await requireCurrentUser(config, database, clerk, request, reply); if (!user) return;
    const { importId } = request.params as { importId: string };
    const job = await database.pool.query(
      `with updated as (
         update import_jobs set status='committing',updated_at=now()
         where id=$1 and user_id=$2 and status in ('review_required','ready_to_commit')
           and not exists(select 1 from import_records where import_job_id=$1 and status='unresolved')
         returning id
       )
       insert into jobs(id,type,payload,max_attempts,timeout_seconds)
       select $3,'import.commit',jsonb_build_object('importId',id,'userId',$2::text),3,900 from updated returning id`,
      [importId, user.id, randomUUID()]
    );
    if (!job.rows[0]) return invalid(reply, "Resolve or skip every import record before committing.");
    return reply.code(202).send({ status: "committing", importedRecords: 0 });
  });
  app.delete("/v1/imports/:importId", async (request, reply) => {
    const user = await requireCurrentUser(config, database, clerk, request, reply); if (!user) return;
    await database.pool.query(`delete from import_jobs where id=$1 and user_id=$2`, [(request.params as { importId: string }).importId, user.id]);
    return reply.code(204).send();
  });

  async function importResource(request: FastifyRequest, reply: FastifyReply, records: boolean) {
    const user = await requireCurrentUser(config, database, clerk, request, reply); if (!user) return;
    const { importId } = request.params as { importId: string };
    const result = records
      ? await database.pool.query(
        `select r.*, coalesce(json_agg(json_build_object('entityType',c.entity_type,'entityId',c.entity_id,'title',coalesce(cm.title,ce.title),'score',c.score,'reasons',c.reasons) order by c.score desc) filter (where c.id is not null),'[]') as candidates
         from import_records r join import_jobs j on j.id=r.import_job_id
         left join import_candidates c on c.import_record_id=r.id
         left join media cm on c.entity_type in ('movie','series') and cm.id=c.entity_id
         left join episodes ce on c.entity_type='episode' and ce.id=c.entity_id
         where j.id=$1 and j.user_id=$2 group by r.id order by r.created_at`,
        [importId, user.id]
      )
      : await database.pool.query(`select * from import_jobs where id=$1 and user_id=$2`, [importId, user.id]);
    return records ? { items: result.rows } : result.rows[0] ?? reply.code(404).send({ error: { code: "NOT_FOUND", message: "Import not found." } });
  }

  app.post("/v1/me/exports", async (request, reply) => {
    const user = await requireCurrentUser(config, database, clerk, request, reply); if (!user) return;
    const id = randomUUID();
    await database.pool.query(`insert into export_jobs(id,user_id,status) values($1,$2,'created')`, [id, user.id]);
    await database.jobs.enqueue({ type: "user.export", payload: { userId: user.id, exportId: id }, maxAttempts: 3, timeoutSeconds: 300 });
    return reply.code(202).send({ id, status: "created" });
  });
  app.get("/v1/me/exports/:exportId", async (request, reply) => {
    const user = await requireCurrentUser(config, database, clerk, request, reply); if (!user) return;
    const result = await database.pool.query(`select id,status,format,payload,created_at as "createdAt" from export_jobs where id=$1 and user_id=$2`, [(request.params as { exportId: string }).exportId, user.id]);
    return result.rows[0] ?? reply.code(404).send({ error: { code: "NOT_FOUND", message: "Export not found." } });
  });

  app.post(
    "/v1/webhooks/clerk",
    { config: { rawBody: true } },
    async (request, reply) => {
      if (!config.CLERK_WEBHOOK_SIGNING_SECRET) {
        return reply.code(503).send({
          error: { code: "WEBHOOK_NOT_CONFIGURED", message: "Clerk webhooks are not configured." }
        });
      }

      if (!request.rawBody) {
        return reply.code(400).send({ error: { code: "MISSING_RAW_BODY", message: "Raw webhook body is required." } });
      }

      let event;
      try {
        event = await verifyWebhook(toWebRequest(request, config.APP_URL), {
          signingSecret: config.CLERK_WEBHOOK_SIGNING_SECRET
        });
      } catch {
        return reply.code(400).send({
          error: { code: "INVALID_WEBHOOK_SIGNATURE", message: "Webhook signature verification failed." }
        });
      }

      await handleClerkEvent(event, database.users);
      return { received: true };
    }
  );

  return app;
}


export async function handleClerkEvent(
  event: { type: string; data: { id?: string | null } },
  users: Pick<Database["users"], "deleteByIdentity">
): Promise<void> {
  if (event.type === "user.deleted" && event.data.id) {
    await users.deleteByIdentity(clerkProvider, event.data.id);
  }
}

async function requireCurrentUser(
  config: ApiConfig,
  database: Database,
  clerk: ReturnType<typeof createClerkClient>,
  request: FastifyRequest,
  reply: FastifyReply
): Promise<UserRecord | null> {
  const token = readBearerToken(request);
  if (!token) return unauthorized(reply);

  try {
    const claims = await verifyToken(token, {
      secretKey: config.CLERK_SECRET_KEY,
      ...(config.APP_ENV === "production" ? { authorizedParties: [config.APP_URL] } : {})
    });
    const existing = await database.users.findByIdentity(clerkProvider, claims.sub);
    if (existing) return existing;

    const clerkUser = await clerk.users.getUser(claims.sub);
    const primaryEmail = clerkUser.emailAddresses.find(
      (email) => email.id === clerkUser.primaryEmailAddressId
    )?.emailAddress ?? null;
    const displayName = clerkUser.fullName || clerkUser.username || primaryEmail || "Watch Time User";

    try {
      return await database.users.createForIdentity({
        id: randomUUID(),
        identityId: randomUUID(),
        provider: clerkProvider,
        providerSubject: clerkUser.id,
        email: primaryEmail,
        username: clerkUser.username,
        displayName
      });
    } catch {
      const racedUser = await database.users.findByIdentity(clerkProvider, claims.sub);
      if (racedUser) return racedUser;
      throw new Error("Failed to provision Clerk user.");
    }
  } catch {
    return unauthorized(reply);
  }
}

function unauthorized(reply: FastifyReply): null {
  reply.code(401).send({
    error: { code: "AUTH_REQUIRED", message: "A valid Clerk session is required." }
  });
  return null;
}

function invalid(reply: FastifyReply, message: string) {
  return reply.code(400).send({ error: { code: "INVALID_REQUEST", message } });
}

function readBearerToken(request: FastifyRequest): string | null {
  const authorization = request.headers.authorization;
  if (!authorization?.startsWith("Bearer ")) return null;
  return authorization.slice("Bearer ".length).trim() || null;
}

function toWebRequest(request: FastifyRequest, appUrl: string): Request {
  const headers = new Headers();
  for (const [key, value] of Object.entries(request.headers)) {
    if (value === undefined) continue;
    headers.set(key, Array.isArray(value) ? value.join(",") : value);
  }

  const body = typeof request.rawBody === "string"
    ? request.rawBody
    : new Uint8Array(request.rawBody!);

  return new Request(new URL(request.url, appUrl), { method: "POST", headers, body });
}

function publicUser(user: UserRecord) {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    displayName: user.displayName,
    role: user.role,
    status: user.status
  };
}

async function hydrateSeries(database: Database, metadata: TmdbMetadataProvider, seriesId: string) {
  const external = await database.pool.query(`select external_id from external_ids where entity_type='media' and entity_id=$1 and source='tmdb'`, [seriesId]);
  const tmdbId = external.rows[0]?.external_id as string | undefined;
  if (!tmdbId) return;
  const details = await metadata.getSeries(tmdbId) as { seasons?: Array<{ season_number: number; name?: string; overview?: string; air_date?: string; poster_path?: string }> };
  for (const season of details.seasons ?? []) {
    const existing = await database.pool.query(`select id from seasons where series_id=$1 and season_number=$2`, [seriesId, season.season_number]);
    const seasonId = existing.rows[0]?.id ?? randomUUID();
    await database.pool.query(
      `insert into seasons(id,series_id,season_number,title,overview,air_date,poster_path) values($1,$2,$3,$4,$5,$6,$7)
       on conflict(series_id,season_number) do update set title=excluded.title,overview=excluded.overview,air_date=excluded.air_date,poster_path=excluded.poster_path`,
      [seasonId,seriesId,season.season_number,season.name??null,season.overview??null,season.air_date||null,season.poster_path??null]
    );
    const seasonDetails = await metadata.getSeason(tmdbId, season.season_number) as { episodes?: Array<{ episode_number:number;name?:string;overview?:string;air_date?:string;runtime?:number }> };
    for (const episode of seasonDetails.episodes ?? []) {
      await database.pool.query(
        `insert into episodes(id,season_id,episode_number,title,overview,air_date,runtime_minutes) values($1,$2,$3,$4,$5,$6,$7)
         on conflict(season_id,episode_number) do update set title=excluded.title,overview=excluded.overview,air_date=excluded.air_date,runtime_minutes=excluded.runtime_minutes,updated_at=now()`,
        [randomUUID(),seasonId,episode.episode_number,episode.name??`Episode ${episode.episode_number}`,episode.overview??null,episode.air_date||null,episode.runtime??null]
      );
    }
  }
}
