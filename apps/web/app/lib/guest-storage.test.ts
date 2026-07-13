import { describe, expect, it } from "vitest";
import { defaultGuestData, guestStorageKey, readGuestData, writeGuestData } from "./guest-storage.js";

describe("guest storage", () => {
  it("returns defaults when no guest state exists", () => {
    expect(readGuestData({ getItem: () => null })).toEqual(defaultGuestData);
  });

  it("normalizes persisted guest state", () => {
    const value = JSON.stringify({
      displayName: "  Austin  ",
      watchedEpisodeIds: ["episode-1", "episode-1", 42]
    });

    expect(readGuestData({ getItem: () => value })).toEqual({
      displayName: "Austin",
      watchedEpisodeIds: ["episode-1"]
    });
  });

  it("writes versioned guest state", () => {
    let entry: [string, string] | undefined;
    writeGuestData(
      { setItem: (key, value) => { entry = [key, value]; } },
      { displayName: "Guest", watchedEpisodeIds: ["episode-1"] }
    );

    expect(entry?.[0]).toBe(guestStorageKey);
    expect(JSON.parse(entry?.[1] ?? "{}").watchedEpisodeIds).toEqual(["episode-1"]);
  });
});
