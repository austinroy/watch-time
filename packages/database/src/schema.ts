import { sql } from "drizzle-orm";
import {
  date,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid
} from "drizzle-orm/pg-core";

const createdAt = timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

export const users = pgTable("users", {
  id: uuid("id").primaryKey(),
  email: text("email"),
  username: text("username"),
  displayName: text("display_name").notNull(),
  role: text("role").notNull().default("user"),
  status: text("status").notNull().default("active"),
  createdAt,
  updatedAt
});

export const authIdentities = pgTable(
  "auth_identities",
  {
    id: uuid("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    providerSubject: text("provider_subject").notNull(),
    createdAt
  },
  (table) => ({
    providerSubjectUnique: uniqueIndex("auth_identities_provider_subject_unique").on(
      table.provider,
      table.providerSubject
    )
  })
);

export const media = pgTable("media", {
  id: uuid("id").primaryKey(),
  mediaType: text("media_type").notNull(),
  title: text("title").notNull(),
  originalTitle: text("original_title"),
  overview: text("overview"),
  releaseYear: integer("release_year"),
  originalLanguage: text("original_language"),
  posterPath: text("poster_path"),
  backdropPath: text("backdrop_path"),
  runtimeMinutes: integer("runtime_minutes"),
  metadataStatus: text("metadata_status").notNull().default("stub"),
  createdAt,
  updatedAt
});

export const externalIds = pgTable(
  "external_ids",
  {
    id: uuid("id").primaryKey(),
    entityType: text("entity_type").notNull(),
    entityId: uuid("entity_id").notNull(),
    source: text("source").notNull(),
    externalId: text("external_id").notNull(),
    createdAt
  },
  (table) => ({
    sourceExternalUnique: uniqueIndex("external_ids_source_external_unique").on(
      table.entityType,
      table.source,
      table.externalId
    ),
    entitySourceUnique: uniqueIndex("external_ids_entity_source_unique").on(
      table.entityType,
      table.entityId,
      table.source
    )
  })
);

export const series = pgTable("series", {
  mediaId: uuid("media_id")
    .primaryKey()
    .references(() => media.id, { onDelete: "cascade" }),
  status: text("status"),
  firstAirDate: date("first_air_date"),
  lastAirDate: date("last_air_date")
});

export const seasons = pgTable(
  "seasons",
  {
    id: uuid("id").primaryKey(),
    seriesId: uuid("series_id")
      .notNull()
      .references(() => series.mediaId, { onDelete: "cascade" }),
    seasonNumber: integer("season_number").notNull(),
    title: text("title"),
    overview: text("overview"),
    airDate: date("air_date"),
    posterPath: text("poster_path")
  },
  (table) => ({
    seriesSeasonUnique: uniqueIndex("seasons_series_number_unique").on(
      table.seriesId,
      table.seasonNumber
    )
  })
);

export const episodes = pgTable(
  "episodes",
  {
    id: uuid("id").primaryKey(),
    seasonId: uuid("season_id")
      .notNull()
      .references(() => seasons.id, { onDelete: "cascade" }),
    episodeNumber: integer("episode_number").notNull(),
    title: text("title").notNull(),
    overview: text("overview"),
    airDate: date("air_date"),
    runtimeMinutes: integer("runtime_minutes"),
    createdAt,
    updatedAt
  },
  (table) => ({
    seasonEpisodeUnique: uniqueIndex("episodes_season_number_unique").on(
      table.seasonId,
      table.episodeNumber
    )
  })
);

export const watchEvents = pgTable(
  "watch_events",
  {
    id: uuid("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    entityType: text("entity_type").notNull(),
    entityId: uuid("entity_id").notNull(),
    watchedAt: timestamp("watched_at", { withTimezone: true }).notNull(),
    source: text("source").notNull().default("manual"),
    importJobId: uuid("import_job_id"),
    importFingerprint: text("import_fingerprint"),
    createdAt
  },
  (table) => ({
    importFingerprintUnique: uniqueIndex("watch_events_user_import_fingerprint_unique")
      .on(table.userId, table.importFingerprint)
      .where(sql`${table.importFingerprint} is not null`)
  })
);

export const userMediaState = pgTable(
  "user_media_state",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    mediaId: uuid("media_id")
      .notNull()
      .references(() => media.id, { onDelete: "cascade" }),
    status: text("status").notNull(),
    lastWatchedAt: timestamp("last_watched_at", { withTimezone: true }),
    createdAt,
    updatedAt
  },
  (table) => ({
    pk: primaryKey({ columns: [table.userId, table.mediaId] })
  })
);

export const watchlistEntries = pgTable(
  "watchlist_entries",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    mediaId: uuid("media_id")
      .notNull()
      .references(() => media.id, { onDelete: "cascade" }),
    createdAt
  },
  (table) => ({
    pk: primaryKey({ columns: [table.userId, table.mediaId] })
  })
);

export const ratings = pgTable(
  "ratings",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    mediaId: uuid("media_id")
      .notNull()
      .references(() => media.id, { onDelete: "cascade" }),
    rating: smallint("rating").notNull(),
    createdAt,
    updatedAt
  },
  (table) => ({
    pk: primaryKey({ columns: [table.userId, table.mediaId] })
  })
);

export const lists = pgTable("lists", {
  id: uuid("id").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description"),
  createdAt,
  updatedAt
});

export const listItems = pgTable(
  "list_items",
  {
    listId: uuid("list_id").notNull().references(() => lists.id, { onDelete: "cascade" }),
    mediaId: uuid("media_id").notNull().references(() => media.id, { onDelete: "cascade" }),
    position: integer("position").notNull().default(0),
    createdAt
  },
  (table) => ({ pk: primaryKey({ columns: [table.listId, table.mediaId] }) })
);

export const importJobs = pgTable("import_jobs", {
  id: uuid("id").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  source: text("source").notNull().default("tvtime"),
  filename: text("filename").notNull(),
  status: text("status").notNull().default("created"),
  totalRecords: integer("total_records").notNull().default(0),
  matchedRecords: integer("matched_records").notNull().default(0),
  importedRecords: integer("imported_records").notNull().default(0),
  errorMessage: text("error_message"),
  createdAt,
  updatedAt
});

export const importRecords = pgTable(
  "import_records",
  {
    id: uuid("id").primaryKey(),
    importJobId: uuid("import_job_id").notNull().references(() => importJobs.id, { onDelete: "cascade" }),
    fingerprint: text("fingerprint").notNull(),
    sourceRecordType: text("source_record_type").notNull(),
    mediaType: text("media_type").notNull(),
    title: text("title").notNull(),
    seasonNumber: integer("season_number"),
    episodeNumber: integer("episode_number"),
    watchedAt: timestamp("watched_at", { withTimezone: true }),
    normalizedPayload: jsonb("normalized_payload").notNull(),
    status: text("status").notNull().default("unresolved"),
    resolvedEntityType: text("resolved_entity_type"),
    resolvedEntityId: uuid("resolved_entity_id"),
    resolution: text("resolution"),
    createdAt,
    updatedAt
  },
  (table) => ({
    jobFingerprintUnique: uniqueIndex("import_records_job_fingerprint_unique").on(
      table.importJobId,
      table.fingerprint
    )
  })
);

export const importCandidates = pgTable("import_candidates", {
  id: uuid("id").primaryKey(),
  importRecordId: uuid("import_record_id").notNull().references(() => importRecords.id, { onDelete: "cascade" }),
  entityType: text("entity_type").notNull(),
  entityId: uuid("entity_id").notNull(),
  score: integer("score").notNull(),
  reasons: jsonb("reasons").notNull(),
  createdAt
});

export const exportJobs = pgTable("export_jobs", {
  id: uuid("id").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("created"),
  format: text("format").notNull().default("json"),
  payload: jsonb("payload"),
  createdAt,
  updatedAt
});

export const jobs = pgTable("jobs", {
  id: uuid("id").primaryKey(),
  type: text("type").notNull(),
  payload: jsonb("payload").notNull(),
  status: text("status").notNull().default("queued"),
  attempts: integer("attempts").notNull().default(0),
  maxAttempts: integer("max_attempts").notNull().default(3),
  runAt: timestamp("run_at", { withTimezone: true }).notNull().defaultNow(),
  lockedAt: timestamp("locked_at", { withTimezone: true }),
  lockedBy: text("locked_by"),
  timeoutSeconds: integer("timeout_seconds").notNull().default(300),
  phase: text("phase"),
  processedItems: integer("processed_items").notNull().default(0),
  totalItems: integer("total_items").notNull().default(0),
  lastError: text("last_error"),
  createdAt,
  updatedAt
});
