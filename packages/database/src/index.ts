export type DatabaseConfig = {
  databaseUrl: string;
};

export const databaseTables = [
  "users",
  "auth_identities",
  "sessions",
  "media",
  "external_ids",
  "series",
  "seasons",
  "episodes",
  "watch_events",
  "user_media_state",
  "watchlist_entries",
  "ratings",
  "import_jobs",
  "import_raw_records",
  "import_records",
  "import_match_candidates",
  "import_resolutions"
] as const;
