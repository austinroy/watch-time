import { describe, expect, it } from "vitest";
import { assertRating, classifyMatch, normalizeTitle, scoreMatch } from "./index.js";

describe("domain rules", () => {
  it("normalizes titles for matching", () => {
    expect(normalizeTitle("  Better Call Saul! ")).toBe("better call saul");
  });

  it("validates the internal rating scale", () => {
    expect(assertRating(10)).toBe(10);
    expect(() => assertRating(11)).toThrow(RangeError);
  });

  it("classifies deterministic match scores", () => {
    expect(classifyMatch(90)).toBe("automatic");
    expect(classifyMatch(70)).toBe("review_required");
    expect(classifyMatch(69)).toBe("unresolved");
    expect(scoreMatch([{ code: "exact_external_id", points: 100 }])).toBe(100);
  });
});
