import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ApiConfig } from "@watch-time/config";
import type { Database } from "@watch-time/database";

vi.mock("@clerk/backend", () => ({
  createClerkClient: () => ({ users: { getUser: vi.fn() } }),
  verifyToken: vi.fn(async () => ({ sub: "clerk-security-test" }))
}));
vi.mock("@clerk/backend/webhooks", () => ({ verifyWebhook: vi.fn() }));

const { buildApp } = await import("./app.js");
const user = { id: "30000000-0000-4000-8000-000000000001", email: null, username: null, displayName: "Security Test", role: "user", status: "active" };
const query = vi.fn(async (..._args: unknown[]) => ({ rows: [], rowCount: 0 }));
const database = {
  pool: { query, totalCount: 0, idleCount: 0, waitingCount: 0 },
  users: { findByIdentity: vi.fn(async () => user) }
} as unknown as Database;
const config = {
  APP_ENV: "test", APP_URL: "http://localhost:3000", DATABASE_URL: "postgresql://localhost/test",
  CLERK_PUBLISHABLE_KEY: "pk_test_security", CLERK_SECRET_KEY: "sk_test_security",
  LOG_LEVEL: "fatal", HOST: "127.0.0.1", PORT: 4000
} as ApiConfig;

beforeEach(() => query.mockClear());

describe("API authorization boundaries", () => {
  it("rejects protected resources without a bearer token", async () => {
    const app = buildApp(config, database);
    const response = await app.inject({ method: "GET", url: "/v1/imports" });
    expect(response.statusCode).toBe(401);
    expect(response.json()).toMatchObject({ error: { code: "AUTH_REQUIRED" } });
    expect(query).not.toHaveBeenCalled();
    await app.close();
  });

  it("scopes import resolution updates to the authenticated user", async () => {
    const app = buildApp(config, database);
    const response = await app.inject({
      method: "PUT", url: "/v1/imports/30000000-0000-4000-8000-000000000002/records/30000000-0000-4000-8000-000000000003/resolution",
      headers: { authorization: "Bearer test-token" },
      payload: { entityType: "episode", entityId: "30000000-0000-4000-8000-000000000004" }
    });
    expect(response.statusCode).toBe(404);
    expect(query.mock.calls[0]?.[1]).toEqual([
      "episode", "30000000-0000-4000-8000-000000000004", "30000000-0000-4000-8000-000000000003",
      "30000000-0000-4000-8000-000000000002", user.id
    ]);
    await app.close();
  });

  it("rejects unsupported resolution entity types", async () => {
    const app = buildApp(config, database);
    const response = await app.inject({
      method: "PUT", url: "/v1/imports/30000000-0000-4000-8000-000000000002/records/30000000-0000-4000-8000-000000000003/resolution",
      headers: { authorization: "Bearer test-token" }, payload: { entityType: "admin", entityId: user.id }
    });
    expect(response.statusCode).toBe(400);
    expect(query).not.toHaveBeenCalled();
    await app.close();
  });
});
