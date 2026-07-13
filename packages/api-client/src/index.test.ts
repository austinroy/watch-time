import { describe, expect, it, vi } from "vitest";
import { ApiRequestError, createApiClient } from "./index.js";

describe("API client", () => {
  it("sends Clerk bearer tokens and encoded search queries", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [] }), { status: 200 }));
    const api = createApiClient({ baseUrl: "http://localhost:4000", accessToken: "session-token", fetchImpl });
    await api.catalogue.search("Star Wars");
    expect(fetchImpl).toHaveBeenCalledWith(new URL("http://localhost:4000/v1/search?q=Star%20Wars"), expect.objectContaining({ headers: expect.objectContaining({ authorization: "Bearer session-token" }) }));
  });

  it("surfaces non-success status codes", async () => {
    const api = createApiClient({ baseUrl: "http://localhost:4000", fetchImpl: vi.fn().mockResolvedValue(new Response(null, { status: 404 })) });
    await expect(api.catalogue.media("missing")).rejects.toEqual(expect.objectContaining({ status: 404 }));
  });
});
