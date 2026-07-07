import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import type { ApiConfig } from "@watch-time/config";
import { healthResponseSchema, openApiInfo } from "@watch-time/contracts";
import Fastify from "fastify";

export function buildApp(config: ApiConfig) {
  const app = Fastify({
    logger: {
      level: config.LOG_LEVEL
    }
  });

  app.register(helmet);
  app.register(cors, {
    origin: config.APP_URL,
    credentials: true
  });
  app.register(rateLimit, {
    max: 300,
    timeWindow: "1 minute"
  });

  app.get("/health/live", async () =>
    healthResponseSchema.parse({
      status: "ok",
      service: "api",
      version: "0.1.0"
    })
  );

  app.get("/health/ready", async () =>
    healthResponseSchema.parse({
      status: "ok",
      service: "api",
      version: "0.1.0"
    })
  );

  app.get("/v1/openapi.json", async () => openApiInfo);

  app.get("/v1/me", async () => ({
    id: "bootstrap-user",
    displayName: "Bootstrap User"
  }));

  return app;
}
