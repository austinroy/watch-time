import { loadWorkerConfig } from "@watch-time/config";

const config = loadWorkerConfig();

console.log(
  JSON.stringify({
    level: config.LOG_LEVEL,
    service: "worker",
    message: "Worker bootstrap ready",
    concurrency: config.WORKER_CONCURRENCY,
    storageDriver: config.STORAGE_DRIVER
  })
);
