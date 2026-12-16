import { describe, expect, it } from "vitest";
import { InMemoryRepository } from "./persistence";

const result = {
  runId: "assessment-1",
  verdict: "ALLOW" as const,
  checks: [],
  freshness: { state: "missing" as const },
  evidence: [],
  explanation: { status: "not_requested" as const },
  pairRegistry: { version: "v1", source: "sample fixture" as const, reviewedAt: "2026-12-16" },
};

describe("durable pending run repository contract", () => {
  it("survives a repository round trip with its owner binding", async () => {
    const repository = new InMemoryRepository();
    const pending = await repository.createPendingRun({
      ownerId: "owner-a",
      result,
      policyVersion: 2,
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
    });

    expect(pending.id).toBeTruthy();
    expect(await repository.getPendingRun("owner-a", pending.id)).toMatchObject({
      id: pending.id,
      ownerId: "owner-a",
      status: "pending",
      result,
    });
    expect(await repository.getPendingRun("owner-b", pending.id)).toBeNull();
  });

  it("does not return an expired pending run and removes it", async () => {
    const repository = new InMemoryRepository();
    const pending = await repository.createPendingRun({
      ownerId: "owner-a",
      result,
      expiresAt: "2026-01-01T00:00:00.000Z",
    });

    expect(await repository.getPendingRun("owner-a", pending.id)).toBeNull();
    expect(repository.pendingRunCountForTesting()).toBe(0);
  });
});
