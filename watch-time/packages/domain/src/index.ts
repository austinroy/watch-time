export type Rating = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export function assertRating(value: number): Rating {
  if (!Number.isInteger(value) || value < 1 || value > 10) {
    throw new RangeError("Ratings must be an integer from 1 to 10.");
  }

  return value as Rating;
}

export function normalizeTitle(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export type MatchSignal =
  | "exact_external_id"
  | "exact_normalized_title"
  | "exact_original_title"
  | "same_release_year"
  | "near_release_year"
  | "same_media_type"
  | "compatible_episode_structure";

export type MatchReason = {
  code: MatchSignal;
  points: number;
};

export type MatchBand = "automatic" | "review_required" | "unresolved";

export function classifyMatch(score: number): MatchBand {
  if (score >= 90) return "automatic";
  if (score >= 70) return "review_required";
  return "unresolved";
}

export function scoreMatch(reasons: MatchReason[]): number {
  const score = reasons.reduce((sum, reason) => sum + reason.points, 0);
  return Math.max(0, Math.min(100, score));
}
