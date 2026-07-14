import type { CanonicalImportRecord } from "@watch-time/importer-core";

export type TvTimeSourceRecord = Record<string, unknown>;

export function isLikelyTvTimeJsonFile(path: string): boolean {
  return path.toLowerCase().endsWith(".json");
}

export function toCanonicalTvTimeRecord(record: TvTimeSourceRecord): CanonicalImportRecord {
  const title = String(record.title ?? record.name ?? "Untitled");

  return {
    source: "tvtime",
    sourceRecordType: String(record.type ?? "unknown"),
    sourceEntityId: record.id == null ? undefined : String(record.id),
    mediaType: record.episode_number != null
      ? "episode"
      : String(record.type ?? "").toLowerCase().includes("movie") ? "movie" : "series",
    title,
    seasonNumber: numberOrUndefined(record.season_number),
    episodeNumber: numberOrUndefined(record.episode_number),
    watchedAt: record.watched_at == null ? undefined : String(record.watched_at),
    sourcePayloadHash: String(record.payload_hash ?? "")
  };
}

function numberOrUndefined(value: unknown): number | undefined {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim() !== "") return Number(value);
  return undefined;
}
