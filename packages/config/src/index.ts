import { z } from "zod";

const appEnvSchema = z.enum(["development", "test", "production"]);
const appModeSchema = z.enum(["single_user", "multi_user"]);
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

const baseSchema = z.object({
  APP_ENV: appEnvSchema.default("development"),
  APP_MODE: appModeSchema.default("multi_user"),
  APP_URL: z.string().url(),
  API_URL: z.string().url(),
  DATABASE_URL: z.string().url(),
  SESSION_SECRET: z.string().min(32),
  API_TOKEN_SIGNING_KEY: z.string().min(32),
  TMDB_API_TOKEN: optionalString,
  IMPORT_MAX_COMPRESSED_BYTES: positiveIntegerSchema.default(104_857_600),
  IMPORT_MAX_UNCOMPRESSED_BYTES: positiveIntegerSchema.default(1_073_741_824),
  IMPORT_MAX_FILE_COUNT: positiveIntegerSchema.default(1000),
  IMPORT_RAW_RETENTION: rawRetentionSchema.default("delete_after_success"),
  STORAGE_DRIVER: storageDriverSchema.default("local"),
  STORAGE_LOCAL_PATH: z.string().min(1).default("/data/uploads"),
  WORKER_CONCURRENCY: positiveIntegerSchema.default(4),
  LOG_LEVEL: logLevelSchema.default("info"),
  HOST: z.string().min(1).default("0.0.0.0"),
  PORT: portSchema.default(4000)
});

export type AppConfig = z.infer<typeof baseSchema>;
export type ApiConfig = AppConfig;
export type WorkerConfig = Pick<
  AppConfig,
  | "APP_ENV"
  | "DATABASE_URL"
  | "IMPORT_MAX_COMPRESSED_BYTES"
  | "IMPORT_MAX_UNCOMPRESSED_BYTES"
  | "IMPORT_MAX_FILE_COUNT"
  | "IMPORT_RAW_RETENTION"
  | "STORAGE_DRIVER"
  | "STORAGE_LOCAL_PATH"
  | "WORKER_CONCURRENCY"
  | "LOG_LEVEL"
>;
export type WebConfig = Pick<AppConfig, "APP_ENV" | "APP_URL" | "API_URL">;

export function loadApiConfig(env: NodeJS.ProcessEnv = process.env): ApiConfig {
  return validateConfig(env);
}

export function loadWorkerConfig(env: NodeJS.ProcessEnv = process.env): WorkerConfig {
  const config = validateConfig(env);

  return {
    APP_ENV: config.APP_ENV,
    DATABASE_URL: config.DATABASE_URL,
    IMPORT_MAX_COMPRESSED_BYTES: config.IMPORT_MAX_COMPRESSED_BYTES,
    IMPORT_MAX_UNCOMPRESSED_BYTES: config.IMPORT_MAX_UNCOMPRESSED_BYTES,
    IMPORT_MAX_FILE_COUNT: config.IMPORT_MAX_FILE_COUNT,
    IMPORT_RAW_RETENTION: config.IMPORT_RAW_RETENTION,
    STORAGE_DRIVER: config.STORAGE_DRIVER,
    STORAGE_LOCAL_PATH: config.STORAGE_LOCAL_PATH,
    WORKER_CONCURRENCY: config.WORKER_CONCURRENCY,
    LOG_LEVEL: config.LOG_LEVEL
  };
}

export function loadWebConfig(env: NodeJS.ProcessEnv = process.env): WebConfig {
  const config = validateConfig(env);

  return {
    APP_ENV: config.APP_ENV,
    APP_URL: config.APP_URL,
    API_URL: config.API_URL
  };
}

export function validateConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = baseSchema.safeParse(env);

  if (!parsed.success) {
    throw new ConfigError(formatZodError(parsed.error));
  }

  const config = parsed.data;

  if (config.APP_ENV === "production") {
    const placeholderFields = [
      ["SESSION_SECRET", config.SESSION_SECRET],
      ["API_TOKEN_SIGNING_KEY", config.API_TOKEN_SIGNING_KEY]
    ].filter(([, value]) => String(value).includes("change-me"));

    if (placeholderFields.length > 0) {
      throw new ConfigError(
        `Invalid production config: replace placeholder secret(s): ${placeholderFields
          .map(([key]) => key)
          .join(", ")}.`
      );
    }
  }

  if (config.STORAGE_DRIVER === "local" && !config.STORAGE_LOCAL_PATH) {
    throw new ConfigError("Invalid config: STORAGE_LOCAL_PATH is required when STORAGE_DRIVER=local.");
  }

  return config;
}

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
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
