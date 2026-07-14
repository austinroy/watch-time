import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";

const DEVELOPMENT_DEFAULTS = {
  APP_URL: "http://localhost:3000",
  API_URL: "http://localhost:4000",
  DATABASE_URL: "postgresql://watch_time:watch_time@localhost:5432/watch_time",
} as const;

const appEnvSchema = z.enum(["development", "test", "production"]);
const logLevelSchema = z.enum(["trace", "debug", "info", "warn", "error", "fatal"]);
const storageDriverSchema = z.enum(["local", "s3"]);
const rawRetentionSchema = z
  .union([
    z.literal("delete_after_success"),
    z.literal("retain_forever"),
    z.string().regex(/^retain_days:\d+$/)
  ])
  .describe("delete_after_success, retain_forever, or retain_days:<n>");

const optionalString = z.preprocess((value) => (value === "" ? undefined : value), z.string().optional());
const portSchema = z.coerce.number().int().min(1).max(65535);
const positiveIntegerSchema = z.coerce.number().int().positive();

const runtimeSchema = z.object({
  APP_ENV: appEnvSchema.default("development")
});

const apiSchema = runtimeSchema.extend({
  APP_URL: z.string().url(),
  DATABASE_URL: z.string().url(),
  CLERK_PUBLISHABLE_KEY: z.string().min(1),
  CLERK_SECRET_KEY: z.string().min(1),
  CLERK_WEBHOOK_SIGNING_SECRET: optionalString,
  TMDB_API_TOKEN: optionalString,
  LOG_LEVEL: logLevelSchema.default("info"),
  HOST: z.string().min(1).default("0.0.0.0"),
  PORT: portSchema.default(4000)
});

const workerSchema = runtimeSchema.extend({
  DATABASE_URL: z.string().url(),
  IMPORT_MAX_COMPRESSED_BYTES: positiveIntegerSchema.default(104_857_600),
  IMPORT_MAX_UNCOMPRESSED_BYTES: positiveIntegerSchema.default(1_073_741_824),
  IMPORT_MAX_FILE_COUNT: positiveIntegerSchema.default(1000),
  IMPORT_RAW_RETENTION: rawRetentionSchema.default("delete_after_success"),
  STORAGE_DRIVER: storageDriverSchema.default("local"),
  STORAGE_LOCAL_PATH: z.string().min(1).default("/tmp/watch-time/uploads"),
  WORKER_CONCURRENCY: positiveIntegerSchema.default(4),
  WORKER_POLL_INTERVAL_MS: positiveIntegerSchema.default(1000),
  WORKER_SHUTDOWN_TIMEOUT_MS: positiveIntegerSchema.default(30000),
  LOG_LEVEL: logLevelSchema.default("info")
});

const webSchema = runtimeSchema.extend({
  APP_URL: z.string().url(),
  API_URL: z.string().url()
});

const databaseSchema = runtimeSchema.extend({
  DATABASE_URL: z.string().url()
});

export type ApiConfig = z.infer<typeof apiSchema>;
export type WorkerConfig = z.infer<typeof workerSchema>;
export type WebConfig = z.infer<typeof webSchema>;
export type DatabaseConfig = z.infer<typeof databaseSchema>;

export function loadApiConfig(env: NodeJS.ProcessEnv = process.env): ApiConfig {
  const config = parseConfig(apiSchema, env);
  assertProductionSecrets(config);
  return config;
}

export function loadWorkerConfig(env: NodeJS.ProcessEnv = process.env): WorkerConfig {
  return parseConfig(workerSchema, env);
}

export function loadWebConfig(env: NodeJS.ProcessEnv = process.env): WebConfig {
  return parseConfig(webSchema, env);
}

export function loadDatabaseConfig(env: NodeJS.ProcessEnv = process.env): DatabaseConfig {
  return parseConfig(databaseSchema, env);
}

export function withEnvFiles(
  env: NodeJS.ProcessEnv = process.env,
  options: { cwd?: string } = {}
): NodeJS.ProcessEnv {
  const cwd = findEnvironmentRoot(options.cwd ?? process.cwd());
  const appEnv = env.APP_ENV ?? "development";
  const files = [".env", `.env.${appEnv}`, ".env.local", `.env.${appEnv}.local`];
  const loaded: Record<string, string> = {};

  for (const file of files) {
    Object.assign(loaded, readEnvFile(path.join(cwd, file)));
  }

  return {
    ...loaded,
    ...env
  };
}

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

function parseConfig<TSchema extends z.ZodTypeAny>(
  schema: TSchema,
  env: NodeJS.ProcessEnv
): z.output<TSchema> {
  const loaded = withEnvFiles(env);
  const appEnv = loaded.APP_ENV ?? "development";
  const values = appEnv === "production" ? loaded : { ...DEVELOPMENT_DEFAULTS, ...loaded };
  const parsed = schema.safeParse(values);

  if (!parsed.success) {
    throw new ConfigError(formatZodError(parsed.error));
  }

  return parsed.data;
}

function assertProductionSecrets(config: ApiConfig): void {
  if (config.APP_ENV !== "production") return;

  if (!config.CLERK_WEBHOOK_SIGNING_SECRET) {
    throw new ConfigError(
      "Invalid production config: CLERK_WEBHOOK_SIGNING_SECRET is required for account-deletion cleanup."
    );
  }

  const placeholderFields = [
    ["CLERK_PUBLISHABLE_KEY", config.CLERK_PUBLISHABLE_KEY],
    ["CLERK_SECRET_KEY", config.CLERK_SECRET_KEY],
    ["CLERK_WEBHOOK_SIGNING_SECRET", config.CLERK_WEBHOOK_SIGNING_SECRET]
  ].filter(([, value]) => ["change-me", "replace-with"].some((placeholder) => value.includes(placeholder)));

  if (placeholderFields.length > 0) {
    throw new ConfigError(
      `Invalid production config: replace placeholder Clerk value(s): ${placeholderFields
        .map(([key]) => key)
        .join(", ")}.`
    );
  }
}

function formatZodError(error: z.ZodError): string {
  const details = error.issues
    .map((issue) => {
      const key = issue.path.join(".") || "config";
      return `${key}: ${issue.message}`;
    })
    .join("; ");

  return `Invalid environment configuration: ${details}.`;
}

function findEnvironmentRoot(start: string): string {
  let current = path.resolve(start);

  while (true) {
    const packageFile = path.join(current, "package.json");
    if (existsSync(packageFile)) {
      try {
        const packageJson = JSON.parse(readFileSync(packageFile, "utf8")) as { name?: string };
        if (packageJson.name === "watch-time") return current;
      } catch {
        // Ignore unrelated or malformed package files while walking upward.
      }
    }

    const parent = path.dirname(current);
    if (parent === current) return start;
    current = parent;
  }
}

function readEnvFile(filePath: string): Record<string, string> {
  if (!existsSync(filePath)) return {};

  const contents = readFileSync(filePath, "utf8");
  const entries: Record<string, string> = {};

  for (const rawLine of contents.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const equalsIndex = line.indexOf("=");
    if (equalsIndex === -1) continue;

    const key = line.slice(0, equalsIndex).trim();
    const value = line.slice(equalsIndex + 1).trim();
    entries[key] = unquote(value);
  }

  return entries;
}

function unquote(value: string): string {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }

  return value;
}
