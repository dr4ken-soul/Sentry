import { describe, expect, it } from "vitest";
import { InMemoryRepository } from "./persistence";

describe("owner-scoped persistence", () => {
  it("does not expose another owner's run", async () => {
    const repo = new InMemoryRepository();
    const run = await repo.createRun("owner-a", { runId: "run-1", verdict: "ALLOW", checks: [], freshness: { state: "missing" }, evidence: [], explanation: { status: "not_requested" }, pairRegistry: { version: "v1", source: "sample fixture", reviewedAt: "2026-01-01" } });
    expect(await repo.getRun("owner-a", run.id)).toBeTruthy();
    expect(await repo.getRun("owner-b", run.id)).toBeNull();
    expect(await repo.listRuns("owner-b")).toEqual([]);
  });
  it("stores only credential hashes and revokes access", async () => {
    const repo = new InMemoryRepository();
    const agent = await repo.createAgent("owner-a", "reviewer");
    const issued = await repo.issueCredential("owner-a", agent.id, "hash-only");
    expect(issued.plaintext).toContain("sentry_");
    expect(issued.storedHash).toBe("hash-only");
    await repo.revokeCredential("owner-a", agent.id);
    expect(await repo.findAgentByCredential("owner-a", "hash-only")).toBeNull();
  });
});
