import { describe, expect, it } from "vitest";
import { InMemoryRepository } from "./persistence";

describe("policy repository versioning", () => {
  it("updates a policy and increments its version", async () => {
    const repo = new InMemoryRepository();
    const policy = { id: "p", version: 1, name: "P", evidenceFallback: "HOLD" as const, rules: { PAIR_ALLOWLIST: { enabled: false }, SIDE_ALLOWLIST: { enabled: false }, ORDER_TYPE_ALLOWLIST: { enabled: false }, MAX_BASE_QTY: { enabled: false }, MAX_LIMIT_NOTIONAL: { enabled: false }, CENTAUR_EVIDENCE_REQUIRED: { enabled: false }, CENTAUR_EVIDENCE_MAX_AGE: { enabled: false } } };
    const created = await repo.createPolicy("owner", policy);
    const updated = await repo.updatePolicy("owner", created.id, { ...policy, name: "P2" });
    expect(updated?.policy.version).toBe(2);
    expect(updated?.policy.name).toBe("P2");
  });
});
