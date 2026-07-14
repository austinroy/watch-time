import { z } from "zod";

export const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    requestId: z.string().optional()
  })
});

export const mediaTypeSchema = z.enum(["movie", "series"]);
export const userMediaStatusSchema = z.enum([
  "plan_to_watch",
  "watching",
  "paused",
  "dropped",
  "completed"
]);

export const healthResponseSchema = z.object({
  status: z.enum(["ok"]),
  service: z.string(),
  version: z.string()
});

export type ApiError = z.infer<typeof apiErrorSchema>;
export type HealthResponse = z.infer<typeof healthResponseSchema>;
export type MediaType = z.infer<typeof mediaTypeSchema>;
export type UserMediaStatus = z.infer<typeof userMediaStatusSchema>;

export const mediaSummarySchema = z.object({
  id: z.string().uuid(),
  mediaType: mediaTypeSchema,
  title: z.string(),
  overview: z.string().nullable(),
  releaseYear: z.number().int().nullable(),
  posterPath: z.string().nullable(),
  status: userMediaStatusSchema.nullable().optional(),
  rating: z.number().int().min(1).max(10).nullable().optional(),
  inWatchlist: z.boolean().optional(),
  watchedCount: z.number().int().nonnegative().optional()
});

export const watchEventSchema = z.object({
  id: z.string().uuid(),
  entityType: z.enum(["movie", "episode"]),
  entityId: z.string().uuid(),
  watchedAt: z.string(),
  title: z.string()
});

export const trackingSummarySchema = z.object({
  library: z.array(mediaSummarySchema),
  upNext: z.array(mediaSummarySchema),
  history: z.array(watchEventSchema),
  stats: z.object({ mediaCount: z.number(), watchCount: z.number(), minutesWatched: z.number() })
});

export const importJobSchema = z.object({
  id: z.string().uuid(),
  filename: z.string(),
  status: z.string(),
  totalRecords: z.number(),
  matchedRecords: z.number(),
  importedRecords: z.number(),
  createdAt: z.string()
});

export type MediaSummary = z.infer<typeof mediaSummarySchema>;
export type WatchEvent = z.infer<typeof watchEventSchema>;
export type TrackingSummary = z.infer<typeof trackingSummarySchema>;
export type ImportJob = z.infer<typeof importJobSchema>;

export const upNextEpisodeSchema = z.object({
  seriesId: z.string().uuid(),
  seriesTitle: z.string(),
  posterPath: z.string().nullable(),
  episodeId: z.string().uuid(),
  episodeTitle: z.string(),
  seasonId: z.string().uuid(),
  seasonNumber: z.number().int(),
  episodeNumber: z.number().int(),
  airDate: z.string().nullable(),
  overview: z.string().nullable(),
  lastWatchedAt: z.string().nullable()
});
export type UpNextEpisode = z.infer<typeof upNextEpisodeSchema>;

export const openApiInfo = {
  openapi: "3.1.0",
  info: {
    title: "Watch Time API",
    version: "0.1.0"
  },
  paths: Object.fromEntries([
    ["/v1/me", ["get", "delete"]], ["/v1/search", ["get"]], ["/v1/media/{mediaId}", ["get"]],
    ["/v1/series/{seriesId}", ["get"]], ["/v1/series/{seriesId}/seasons", ["get"]], ["/v1/seasons/{seasonId}", ["get"]],
    ["/v1/me/library", ["get"]], ["/v1/me/up-next", ["get"]], ["/v1/me/history", ["get"]], ["/v1/me/stats", ["get"]],
    ["/v1/episodes/{episodeId}/watches", ["post"]], ["/v1/movies/{movieId}/watches", ["post"]], ["/v1/watch-events/{watchEventId}", ["delete"]],
    ["/v1/media/{mediaId}/state", ["put", "delete"]], ["/v1/media/{mediaId}/watchlist", ["put", "delete"]], ["/v1/media/{mediaId}/rating", ["put", "delete"]],
    ["/v1/imports", ["get", "post"]], ["/v1/imports/{importId}", ["get", "delete"]], ["/v1/imports/{importId}/records", ["get"]],
    ["/v1/imports/{importId}/records/{recordId}/resolution", ["put"]], ["/v1/imports/{importId}/commit", ["post"]],
    ["/v1/imports/{importId}/issues", ["get"]], ["/v1/imports/{importId}/bulk-resolution", ["post"]],
    ["/v1/me/exports", ["post"]], ["/v1/me/exports/{exportId}", ["get"]]
  ].map(([path, methods]) => [path, Object.fromEntries((methods as string[]).map(method => [method, { responses: { "200": { description: "Success" } } }]))]))
} as const;
