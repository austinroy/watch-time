import { describe, expect, it } from "vitest";
import { fingerprintImportRecord } from "./index.js";

describe("import fingerprints", () => {
  it("creates stable fingerprints for duplicate-safe imports", () => {
    const record = {
      source: "tvtime" as const,
      sourceRecordType: "watch",
      sourceEntityId: "episode-1",
      mediaType: "episode" as const,
      title: "Pilot",
      seasonNumber: 1,
      episodeNumber: 1,
      watchedAt: "2026-07-07T12:00:00Z",
      sourcePayloadHash: "abc"
    };

    expect(fingerprintImportRecord(record)).toBe(fingerprintImportRecord(record));
  });
});
