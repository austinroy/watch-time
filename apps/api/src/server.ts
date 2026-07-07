import { loadApiConfig } from "@watch-time/config";
import { createDatabase } from "@watch-time/database";
import { buildApp } from "./app.js";

const config = loadApiConfig();
const database = createDatabase({ databaseUrl: config.DATABASE_URL });
const app = buildApp(config, database);

const shutdown = async () => {
  await app.close();
  await database.close();
};

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);

await app.listen({ port: config.PORT, host: config.HOST });
