const concurrency = Number(process.env.WORKER_CONCURRENCY ?? 4);

console.log(
  JSON.stringify({
    level: "info",
    service: "worker",
    message: "Worker bootstrap ready",
    concurrency
  })
);
