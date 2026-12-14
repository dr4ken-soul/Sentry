import { describe, expect, it } from "vitest";
import { InMemoryRepository } from "./persistence";

describe("account deletion", () => {
  it("removes linked runs, policies and agents", async () => {
    const repo = new InMemoryRepository();
    const policy = await repo.createPolicy("owner", { id: "p", version: 1, name: "P", evidenceFallback: "HOLD", rules: { PAIR_ALLOWLIST: { enabled: false }, SIDE_ALLOWLIST: { enabled: false }, ORDER_TYPE_ALLOWLIST: { enabled: false }, MAX_BASE_QTY: { enabled: false }, MAX_LIMIT_NOTIONAL: { enabled: false }, CENTAUR_EVIDENCE_REQUIRED: { enabled: false }, CENTAUR_EVIDENCE_MAX_AGE: { enabled: false } } });
    await repo.createRun("owner", { runId: "r", verdict: "ALLOW", checks: [], freshness: { state: "missing" }, evidence: [], explanation: { status: "not_requested" }, pairRegistry: { version: "v", source: "sample fixture", reviewedAt: "2026-01-01" } });
    await repo.createAgent("owner", "agent");
    expect(await repo.deleteAccount("owner")).toBe(true);
    expect(await repo.listRuns("owner")).toEqual([]);
    expect(await repo.listPolicies("owner")).toEqual([]);
    expect(await repo.listAgents("owner")).toEqual([]);
    expect(policy.ownerId).toBe("owner");
  });
});
