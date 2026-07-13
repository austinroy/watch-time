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

const developmentClerkEnv = {
  VITE_CLERK_PUBLISHABLE_KEY: "pk_test_example",
  CLERK_PUBLISHABLE_KEY: "pk_test_example",
  CLERK_SECRET_KEY: "sk_test_example",
  CLERK_WEBHOOK_SIGNING_SECRET: "whsec_example"
};

const productionApiEnv = {
  APP_ENV: "production",
  APP_URL: "https://watch.example.com",
  DATABASE_URL: "postgresql://watch_time:secret@database:5432/watch_time",
  CLERK_PUBLISHABLE_KEY: "pk_live_example",
  CLERK_SECRET_KEY: "sk_live_example",
  CLERK_WEBHOOK_SIGNING_SECRET: "whsec_live_example"
};

describe("config validation", () => {
  it("uses safe defaults for database and worker development", () => {
    expect(loadWorkerConfig({}).STORAGE_LOCAL_PATH).toBe("/tmp/watch-time/uploads");
    expect(loadDatabaseConfig({}).DATABASE_URL).toContain("localhost:5432");
  });

  it("requires Clerk configuration for API and web authentication", () => {
    expect(() => loadApiConfig({ CLERK_PUBLISHABLE_KEY: "", CLERK_SECRET_KEY: "", CLERK_WEBHOOK_SIGNING_SECRET: "" })).toThrow(ConfigError);
    expect(loadApiConfig(developmentClerkEnv).DATABASE_URL).toContain("localhost:5432");
    expect(loadWebConfig(developmentClerkEnv).API_URL).toBe("http://localhost:4000");
  });

  it("validates only the variables required by each service", () => {
    expect(
      loadWebConfig({
        APP_ENV: "production",
        APP_URL: "https://watch.example.com",
        API_URL: "https://api.watch.example.com",
        VITE_CLERK_PUBLISHABLE_KEY: "pk_live_example",
        CLERK_SECRET_KEY: "sk_live_example"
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
        CLERK_PUBLISHABLE_KEY: "",
        CLERK_SECRET_KEY: "",
        CLERK_WEBHOOK_SIGNING_SECRET: ""
      })
    ).toThrow(ConfigError);
    expect(() => loadApiConfig(productionApiEnv)).not.toThrow();
  });

  it("rejects placeholder Clerk values in production", () => {
    expect(() =>
      loadApiConfig({
        ...productionApiEnv,
        CLERK_SECRET_KEY: "replace-with-clerk-secret-key"
      })
    ).toThrow(/placeholder Clerk value/);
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
