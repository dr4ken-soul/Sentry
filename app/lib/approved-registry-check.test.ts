import { describe, expect, it } from "vitest";
import { evaluate } from "./evaluator";
import { samplePolicy } from "./policy";
import { resolveApprovedPairRegistry } from "./approved-pair-registry";

/**
 * The maintained approved registry is consulted by the pair allowlist check.
 *
 * The specification requires that a pair absent from the maintained
 * Sentry-approved registry is rejected, independently of the owner's policy
 * allowlist.
 */

const intent = {
  schema: "FIX.Latest:NewOrderSingle@JSONv1",
  header: { MsgType: "D" as const },
  ClOrdID: "registry-1",
  Symbol: "SOL/USD",
  Side: "1" as const,
  TransactTime: "2026-01-01T00:00:00.000Z",
  OrderQty: "0.5",
  OrdType: "2" as const,
  Price: "60000",
  TimeInForce: "0" as const,
};

const registry = resolveApprovedPairRegistry();

describe("the pair allowlist check consults the approved registry", () => {
  it("rejects a pair that the owner's policy allows but the approved registry does not", () => {
    const policy = {
      ...samplePolicy,
      rules: { ...samplePolicy.rules, PAIR_ALLOWLIST: { enabled: true, allowedPairs: ["SOL/USD"] } },
    };
    const result = evaluate(
      intent,
      policy,
      { state: "present", observedAt: "2026-01-01T00:00:00.000Z", references: [] },
      "2026-01-01T00:00:00.000Z",
      registry,
    );
    const pair = result.checks.find(check => check.checkId === "PAIR_ALLOWLIST");
    expect(pair?.outcome).toBe("fail");
    expect(pair?.reason).toMatch(/approved registry/i);
  });

  it("accepts a pair that is in the approved registry", () => {
    const policy = {
      ...samplePolicy,
      rules: { ...samplePolicy.rules, PAIR_ALLOWLIST: { enabled: true, allowedPairs: ["BTC/USD"] } },
    };
    const result = evaluate(
      { ...intent, Symbol: "BTC/USD" },
      policy,
      { state: "present", observedAt: "2026-01-01T00:00:00.000Z", references: [] },
      "2026-01-01T00:00:00.000Z",
      registry,
    );
    const pair = result.checks.find(check => check.checkId === "PAIR_ALLOWLIST");
    expect(pair?.outcome).toBe("pass");
  });
});
