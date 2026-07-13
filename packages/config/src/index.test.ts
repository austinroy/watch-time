import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  ConfigError,
  loadApiConfig,
  loadDatabaseConfig,
  loadWebConfig,
  loadWorkerConfig,
  withEnvFiles
} from "./index.js";

const productionApiEnv = {
  APP_ENV: "production",
  APP_URL: "https://watch.example.com",
  DATABASE_URL: "postgresql://watch_time:secret@database:5432/watch_time",
  SESSION_SECRET: "production-session-secret-at-least-32-chars",
  API_TOKEN_SIGNING_KEY: "production-token-signing-key-at-least-32"
};

describe("config validation", () => {
  it("uses safe defaults for local development", () => {
    expect(loadApiConfig({}).DATABASE_URL).toContain("localhost:5432");
    expect(loadWebConfig({}).API_URL).toBe("http://localhost:4000");
    expect(loadWorkerConfig({}).STORAGE_LOCAL_PATH).toBe("/tmp/watch-time/uploads");
    expect(loadDatabaseConfig({}).DATABASE_URL).toContain("localhost:5432");
  });

  it("validates only the variables required by each service", () => {
    expect(
      loadWebConfig({
        APP_ENV: "production",
        APP_URL: "https://watch.example.com",
        API_URL: "https://api.watch.example.com"
      }).API_URL
    ).toBe("https://api.watch.example.com");

    expect(
      loadWorkerConfig({
        APP_ENV: "production",
        DATABASE_URL: "postgresql://watch_time:secret@database:5432/watch_time"
      }).WORKER_CONCURRENCY
    ).toBe(4);
  });

  it("requires explicit production API values", () => {
    expect(() =>
      loadApiConfig({
        APP_ENV: "production",
        APP_URL: "",
        DATABASE_URL: "",
        SESSION_SECRET: "",
        API_TOKEN_SIGNING_KEY: ""
      })
    ).toThrow(ConfigError);
    expect(() => loadApiConfig(productionApiEnv)).not.toThrow();
  });

  it("rejects development and placeholder secrets in production", () => {
    expect(() =>
      loadApiConfig({
        ...productionApiEnv,
        SESSION_SECRET: "development-session-secret-not-for-production"
      })
    ).toThrow(/placeholder secret/);

    expect(() =>
      loadApiConfig({
        ...productionApiEnv,
        API_TOKEN_SIGNING_KEY: "replace-with-at-least-32-random-characters"
      })
    ).toThrow(/placeholder secret/);
  });

  it("loads root env files without overriding explicit environment values", () => {
    const cwd = mkdtempSync(path.join(tmpdir(), "watch-time-config-"));
    const packageCwd = path.join(cwd, "packages", "config");
    mkdirSync(packageCwd, { recursive: true });
    writeFileSync(path.join(cwd, "package.json"), JSON.stringify({ name: "watch-time" }));
    writeFileSync(
      path.join(cwd, ".env"),
      ["APP_URL=http://localhost:3001", "API_URL=http://localhost:4001", "LOG_LEVEL=debug"].join("\n")
    );

    const env = withEnvFiles({ LOG_LEVEL: "info" }, { cwd: packageCwd });

    expect(env.APP_URL).toBe("http://localhost:3001");
    expect(env.LOG_LEVEL).toBe("info");
  });
});
