import { loadApiConfig } from "@watch-time/config";
import { buildApp } from "./app.js";

const config = loadApiConfig();
const app = buildApp(config);

await app.listen({ port: config.PORT, host: config.HOST });
