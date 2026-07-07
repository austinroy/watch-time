import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ConfigError, loadApiConfig, withEnvFiles } from "./index.js";

const validEnv = {
  APP_ENV: "development",
  APP_MODE: "multi_user",
  APP_URL: "http://localhost:3000",
  API_URL: "http://localhost:4000",
  DATABASE_URL: "postgresql://watch_time:watch_time@localhost:5432/watch_time",
  SESSION_SECRET: "dev-session-secret-at-least-32-chars",
  API_TOKEN_SIGNING_KEY: "dev-token-signing-key-at-least-32",
  IMPORT_MAX_COMPRESSED_BYTES: "104857600",
  IMPORT_MAX_UNCOMPRESSED_BYTES: "1073741824",
  IMPORT_MAX_FILE_COUNT: "1000",
  IMPORT_RAW_RETENTION: "delete_after_success",
  STORAGE_DRIVER: "local",
  STORAGE_LOCAL_PATH: "/tmp/watch-time/uploads",
  WORKER_CONCURRENCY: "4",
  LOG_LEVEL: "info"
};

describe("config validation", () => {
  it("loads typed config from environment variables", () => {
    const config = loadApiConfig(validEnv);

    expect(config.APP_ENV).toBe("development");
    expect(config.WORKER_CONCURRENCY).toBe(4);
    expect(config.IMPORT_MAX_FILE_COUNT).toBe(1000);
  });

  it("fails when required values are missing", () => {
    expect(() => loadApiConfig({})).toThrow(ConfigError);
  });

  it("rejects placeholder secrets in production", () => {
    expect(() =>
      loadApiConfig({
        ...validEnv,
        APP_ENV: "production",
        SESSION_SECRET: "change-me-in-production-and-long-enough",
        API_TOKEN_SIGNING_KEY: "change-me-in-production-and-long-enough"
      })
    ).toThrow(/placeholder secret/);
  });

  it("loads values from local env files without overriding explicit environment values", () => {
    const cwd = mkdtempSync(path.join(tmpdir(), "watch-time-config-"));
    writeFileSync(
      path.join(cwd, ".env"),
      [
        "APP_URL=http://localhost:3000",
        "API_URL=http://localhost:4000",
        "DATABASE_URL=postgresql://watch_time:watch_time@localhost:5432/watch_time",
        "SESSION_SECRET=file-session-secret-at-least-32-chars",
        "API_TOKEN_SIGNING_KEY=file-token-signing-key-at-least-32",
        "LOG_LEVEL=debug"
      ].join("\n")
    );

    const env = withEnvFiles({ LOG_LEVEL: "info" }, { cwd });

    expect(env.APP_URL).toBe("http://localhost:3000");
    expect(env.LOG_LEVEL).toBe("info");
  });
});
