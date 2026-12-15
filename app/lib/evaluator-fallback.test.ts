import { describe, expect, it } from "vitest";
import { evaluate } from "./evaluator";
import { samplePolicy } from "./policy";
import { sampleIntent } from "./sample";

describe("evidence fallback aggregation", () => {
  it("allows unresolved evidence only when fallback is explicitly ALLOW", () => {
    const policy = { ...samplePolicy, evidenceFallback: "ALLOW" as const, rules: { ...samplePolicy.rules, CENTAUR_EVIDENCE_REQUIRED: { enabled: true } } };
    const result = evaluate(sampleIntent, policy, { state: "missing" }, "2026-12-13T12:00:01.000Z", { version: "sample-fixture-v1", source: "sample fixture", reviewedAt: "2026-12-13T12:00:00.000Z" });
    expect(result.freshness.fallbackApplied).toBe("ALLOW");
    expect(result.verdict).toBe("ALLOW");
  });
});
