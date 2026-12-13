import { describe, expect, it } from "vitest";
import { InMemoryRepository } from "./persistence";
import { hashCredential, verifyCredential } from "./credentials";

describe("agent authentication", () => {
  it("accepts only the active hash and rejects revoked credentials", async () => {
    const repo = new InMemoryRepository(); const agent = await repo.createAgent("owner", "bot");
    const raw = "sentry_live_example"; const hash = await hashCredential(raw, "pepper");
    await repo.issueCredential("owner", agent.id, hash);
    const storedHash = await repo.findCredentialHash(raw, "pepper"); expect(storedHash).toBeTruthy(); expect(await verifyCredential(raw, "pepper", storedHash!)).toBe(true);
    await repo.revokeCredential("owner", agent.id);
    expect(await repo.findCredentialHash(raw, "pepper")).toBeNull();
  });
});
