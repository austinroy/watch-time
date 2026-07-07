import { createHash } from "node:crypto";

export const importStatuses = [
  "created",
  "uploaded",
  "validating",
  "extracting",
  "normalizing",
  "matching",
  "review_required",
  "ready_to_commit",
  "committing",
  "completed",
  "failed",
  "cancelled"
] as const;

export type ImportStatus = (typeof importStatuses)[number];

export type CanonicalImportRecord = {
  source: "tvtime";
  sourceRecordType: string;
  sourceEntityId?: string;
  mediaType: "movie" | "series" | "episode";
  title: string;
  originalTitle?: string;
  releaseYear?: number;
  seasonNumber?: number;
  episodeNumber?: number;
  watchedAt?: string;
  rating?: number;
  state?: "plan_to_watch" | "watching" | "paused" | "dropped" | "completed";
  sourcePayloadHash: string;
};

export function fingerprintImportRecord(record: CanonicalImportRecord): string {
  const stableIdentity = [
    record.source,
    record.sourceRecordType,
    record.sourceEntityId ?? record.title.toLowerCase().trim(),
    record.mediaType,
    record.seasonNumber ?? "",
    record.episodeNumber ?? "",
    record.watchedAt ?? ""
  ].join("|");

  return createHash("sha256").update(stableIdentity).digest("hex");
}
