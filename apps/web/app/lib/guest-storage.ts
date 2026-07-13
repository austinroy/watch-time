export const guestStorageKey = "watch-time:guest:v1";

export type GuestData = {
  displayName: string;
  watchedEpisodeIds: string[];
};

export const defaultGuestData: GuestData = {
  displayName: "Guest",
  watchedEpisodeIds: []
};

export function readGuestData(storage: Pick<Storage, "getItem">): GuestData {
  try {
    const value = storage.getItem(guestStorageKey);
    if (!value) return defaultGuestData;

    const parsed = JSON.parse(value) as Partial<GuestData>;
    return {
      displayName:
        typeof parsed.displayName === "string" && parsed.displayName.trim()
          ? parsed.displayName.trim().slice(0, 120)
          : defaultGuestData.displayName,
      watchedEpisodeIds: Array.isArray(parsed.watchedEpisodeIds)
        ? [...new Set(parsed.watchedEpisodeIds.filter((id): id is string => typeof id === "string"))]
        : []
    };
  } catch {
    return defaultGuestData;
  }
}

export function writeGuestData(storage: Pick<Storage, "setItem">, data: GuestData): void {
  try {
    storage.setItem(guestStorageKey, JSON.stringify(data));
  } catch {
    // Guest persistence is best-effort when storage is disabled or full.
  }
}
