import { describe, expect, it, vi } from "vitest";
import { TmdbMetadataProvider } from "./index.js";

describe("TmdbMetadataProvider", () => {
  it("normalizes movie and series search results and ignores people", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify({ results: [
      { id: 1, media_type: "movie", title: "Arrival", release_date: "2016-11-11", overview: "First contact" },
      { id: 2, media_type: "tv", name: "Severance", first_air_date: "2022-02-18" },
      { id: 3, media_type: "person", name: "Someone" }
    ] }), { status: 200 }));
    const provider = new TmdbMetadataProvider("test-token", fetchImpl);

    const results = await provider.search({ query: "arrival" });

    expect(results).toHaveLength(2);
    expect(results[0]).toMatchObject({ externalId: "1", mediaType: "movie", releaseYear: 2016 });
    expect(results[1]).toMatchObject({ externalId: "2", mediaType: "series", releaseYear: 2022 });
    expect(fetchImpl).toHaveBeenCalledWith(expect.any(URL), expect.objectContaining({ headers: expect.objectContaining({ authorization: "Bearer test-token" }) }));
  });

  it("rejects unsuccessful upstream responses", async () => {
    const provider = new TmdbMetadataProvider("test-token", vi.fn().mockResolvedValue(new Response(null, { status: 401 })));
    await expect(provider.search({ query: "test" })).rejects.toThrow("TMDb request failed: 401");
  });
});
