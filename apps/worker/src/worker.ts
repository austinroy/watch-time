import { loadWorkerConfig } from "@watch-time/config";
import { createDatabase, type Database } from "@watch-time/database";
import { createLogger } from "@watch-time/observability";
import { randomUUID } from "node:crypto";

const config = loadWorkerConfig();
const database = createDatabase({ databaseUrl: config.DATABASE_URL });
const logger = createLogger("worker", config.LOG_LEVEL);
const workerId = `worker-${randomUUID()}`;
const active = new Set<Promise<void>>();
let stopping = false;

process.once("SIGINT", () => { stopping = true; });
process.once("SIGTERM", () => { stopping = true; });

const recovered = await database.jobs.recoverStale();
logger.info("Worker started", { worker_id: workerId, concurrency: config.WORKER_CONCURRENCY, recovered_jobs: recovered });

while (!stopping) {
  while (!stopping && active.size < config.WORKER_CONCURRENCY) {
    const job = await database.jobs.claim(workerId);
    if (!job) break;
    const running = runJob(database, job).finally(() => active.delete(running));
    active.add(running);
  }
  await delay(config.WORKER_POLL_INTERVAL_MS);
}

await Promise.race([Promise.allSettled(active), delay(config.WORKER_SHUTDOWN_TIMEOUT_MS)]);
await database.close();
logger.info("Worker stopped", { worker_id: workerId });

type ClaimedJob = { id:string;type:string;payload:unknown;attempts:number;timeoutSeconds:number };

async function runJob(database: Database, job: ClaimedJob) {
  const startedAt = performance.now();
  logger.info("Job started", { job_id: job.id, job_type: job.type, attempt: job.attempts });
  try {
    await Promise.race([handleJob(database, job), timeout(job.timeoutSeconds * 1000)]);
    await database.jobs.complete(job.id);
    logger.info("Job completed", { job_id: job.id, job_type: job.type, duration_ms: Math.round(performance.now()-startedAt) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown job error";
    await database.jobs.fail(job.id, message);
    logger.error("Job failed", { job_id: job.id, job_type: job.type, duration_ms: Math.round(performance.now()-startedAt), error_code: "JOB_FAILED", error: message });
  }
}

async function handleJob(database: Database, job: Pick<ClaimedJob,"id"|"type"|"payload">) {
  const payload = job.payload as Record<string, unknown>;
  if (job.type.startsWith("import.")) {
    const importId = String(payload.importId ?? "");
    if (!importId) throw new Error("Import jobs require importId.");
    const phase = job.type.slice("import.".length);
    await database.jobs.progress(job.id, phase, 0, Number(payload.totalItems ?? 0));
    await database.pool.query(`update import_jobs set status=$2,updated_at=now() where id=$1`, [importId, phase === "commit" ? "committing" : phase]);
    return;
  }
  switch (job.type) {
    case "user.export": {
      const userId=String(payload.userId??""); const exportId=String(payload.exportId??"");
      if(!userId||!exportId) throw new Error("Export jobs require userId and exportId.");
      const [library,history,user]=await Promise.all([database.tracking.library(userId),database.tracking.history(userId,10000),database.pool.query(`select id,email,username,display_name as "displayName" from users where id=$1`,[userId])]);
      await database.pool.query(`update export_jobs set status='completed',payload=$2,updated_at=now() where id=$1`,[exportId,{exportedAt:new Date().toISOString(),profile:user.rows[0],library,history}]);
      return;
    }
    case "metadata.refresh": await database.jobs.progress(job.id, "refresh", 1, 1); return;
    case "maintenance.cleanup":
      await database.pool.query(`delete from jobs where status in ('completed','failed','cancelled') and updated_at<now()-interval '30 days'`);
      await database.pool.query(`delete from export_jobs where created_at<now()-interval '7 days'`); return;
    default: throw new Error(`Unsupported job type: ${job.type}`);
  }
}

function delay(ms:number){return new Promise<void>(resolve=>setTimeout(resolve,ms));}
function timeout(ms:number){return new Promise<never>((_,reject)=>setTimeout(()=>reject(new Error("Job timed out.")),ms));}
