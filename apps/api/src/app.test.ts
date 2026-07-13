import { describe, expect, it, vi } from "vitest";
import { handleClerkEvent } from "./app.js";

describe("Clerk lifecycle events", () => {
  it("deletes the local user mapped to a deleted Clerk account", async () => {
    const deleteByIdentity = vi.fn().mockResolvedValue(true);

    await handleClerkEvent(
      { type: "user.deleted", data: { id: "user_clerk_123" } },
      { deleteByIdentity }
    );

    expect(deleteByIdentity).toHaveBeenCalledWith("clerk", "user_clerk_123");
  });

  it("ignores unrelated or incomplete events", async () => {
    const deleteByIdentity = vi.fn().mockResolvedValue(false);

    await handleClerkEvent({ type: "user.updated", data: { id: "user_clerk_123" } }, { deleteByIdentity });
    await handleClerkEvent({ type: "user.deleted", data: {} }, { deleteByIdentity });

    expect(deleteByIdentity).not.toHaveBeenCalled();
  });
});
