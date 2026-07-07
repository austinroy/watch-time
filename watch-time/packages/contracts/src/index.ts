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

export const openApiInfo = {
  openapi: "3.1.0",
  info: {
    title: "Watch Time API",
    version: "0.1.0"
  }
} as const;
