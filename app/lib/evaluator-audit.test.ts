import { describe, expect, it } from "vitest";
import { evaluate } from "./evaluator";
import { emptyPolicy, samplePolicy } from "./policy";
import { sampleEvidence, sampleIntent } from "./sample";

function policy(overrides: Partial<typeof samplePolicy> = {}, rules = {}) {
  return { ...samplePolicy, ...overrides, rules: { ...samplePolicy.rules, ...rules } } as any;
}

const registry = { version: "sample-fixture-v1", source: "sample fixture" as const, reviewedAt: "2026-12-13T12:00:00.000Z" };

describe("audited evaluator semantics", () => {
  it("applies configured BLOCK fallback as BLOCK", () => {
    const result = evaluate(sampleIntent, policy({ evidenceFallback: "BLOCK" }, { CENTAUR_EVIDENCE_REQUIRED: { enabled: true } }), { state: "missing" }, "2026-12-13T12:00:01.000Z", registry);
    expect(result.freshness.fallbackApplied).toBe("BLOCK");
    expect(result.verdict).toBe("BLOCK");
    expect(result.checks.find(c => c.checkId === "CENTAUR_EVIDENCE_REQUIRED")?.outcome).toBe("unknown");
  });

  it("keeps missing evidence unknown with ALLOW fallback while aggregating explicit ALLOW", () => {
    const result = evaluate(sampleIntent, policy({ evidenceFallback: "ALLOW" }, { CENTAUR_EVIDENCE_REQUIRED: { enabled: true } }), { state: "missing" }, "2026-12-13T12:00:01.000Z", registry);
    expect(result.checks.find(c => c.checkId === "CENTAUR_EVIDENCE_REQUIRED")?.outcome).toBe("unknown");
    expect(result.verdict).toBe("ALLOW");
  });

  it("does not pass enabled rules whose configured values are missing", () => {
    const result = evaluate(sampleIntent, policy({}, { PAIR_ALLOWLIST: { enabled: true }, SIDE_ALLOWLIST: { enabled: true }, ORDER_TYPE_ALLOWLIST: { enabled: true }, MAX_BASE_QTY: { enabled: true }, MAX_LIMIT_NOTIONAL: { enabled: true } }), { state: "present" }, "2026-12-13T12:00:01.000Z", registry);
    for (const id of ["PAIR_ALLOWLIST", "SIDE_ALLOWLIST", "ORDER_TYPE_ALLOWLIST", "MAX_BASE_QTY", "MAX_LIMIT_NOTIONAL"]) {
      expect(result.checks.find(c => c.checkId === id)?.outcome).toBe("unknown");
    }
    expect(result.verdict).toBe("HOLD");
  });

  it("marks disabled allowlist rules not applicable", () => {
    const result = evaluate(sampleIntent, emptyPolicy("Disabled"), { state: "present" }, "2026-12-13T12:00:01.000Z", registry);
    expect(result.checks.find(c => c.checkId === "PAIR_ALLOWLIST")?.outcome).toBe("not_applicable");
  });

  it("preserves denied and unavailable evidence freshness states", () => {
    const denied = evaluate(sampleIntent, policy({}, { CENTAUR_EVIDENCE_REQUIRED: { enabled: true } }), { state: "denied" }, "2026-12-13T12:00:01.000Z", registry);
    const unavailable = evaluate(sampleIntent, policy({}, { CENTAUR_EVIDENCE_REQUIRED: { enabled: true } }), { state: "unavailable" }, "2026-12-13T12:00:01.000Z", registry);
    expect(denied.freshness.state).toBe("denied");
    expect(unavailable.freshness.state).toBe("unavailable");
  });

  it("preserves evidence references and pair registry attribution from context", () => {
    const references = [{ sourceType: "Centaur", sourceId: "ref-1", url: "https://example.test/ref", attribution: "Provider", sourceAt: "2026-12-13T11:59:00.000Z" }];
    const result = evaluate(sampleIntent, samplePolicy, { ...sampleEvidence, references }, "2026-12-13T12:00:01.000Z", { version: "registry-7", source: "Sentry approved registry", reviewedAt: "2026-12-13T11:00:00.000Z" });
    expect(result.evidence).toEqual(references);
    expect(result.pairRegistry).toEqual({ version: "registry-7", source: "Sentry approved registry", reviewedAt: "2026-12-13T11:00:00.000Z" });
  });
});
