import { describe, expect, it } from "vitest";
import { evaluate } from "./evaluator";
import type { Policy, TradeIntent } from "./types";

const intent: TradeIntent = {
  schema: "FIX.Latest:NewOrderSingle@JSONv1",
  header: { MsgType: "D" },
  ClOrdID: "demo-1",
  Symbol: "BTC/USD",
  Side: "1",
  TransactTime: "2026-12-13T12:00:00.000Z",
  OrderQty: "0.5",
  OrdType: "2",
  Price: "60000",
  TimeInForce: "0",
};

const basePolicy: Policy = {
  id: "p1",
  version: 1,
  name: "Test",
  evidenceFallback: "HOLD",
  rules: {
    PAIR_ALLOWLIST: { enabled: true, allowedPairs: ["BTC/USD"] },
    SIDE_ALLOWLIST: { enabled: true, allowedSides: ["1"] },
    ORDER_TYPE_ALLOWLIST: { enabled: true, allowedOrderTypes: ["2"] },
    MAX_BASE_QTY: { enabled: true, maxBaseQty: "1" },
    MAX_LIMIT_NOTIONAL: { enabled: true, maxLimitNotional: "50000" },
    CENTAUR_EVIDENCE_REQUIRED: { enabled: false },
    CENTAUR_EVIDENCE_MAX_AGE: { enabled: false, maxAgeSeconds: 3600 },
  },
};

const registry = { version: "test-registry-v1", source: "Sentry approved registry" as const, reviewedAt: "2026-12-13T12:00:00.000Z" };

describe("deterministic evaluator", () => {
  it("allows a valid limit order", () => {
    const result = evaluate(intent, basePolicy, { state: "missing" }, "2026-12-13T12:00:01.000Z", registry);
    expect(result.verdict).toBe("ALLOW");
    expect(result.checks.map(c => c.checkId)).toEqual(["PAIR_ALLOWLIST", "SIDE_ALLOWLIST", "ORDER_TYPE_ALLOWLIST", "MAX_BASE_QTY", "MAX_LIMIT_NOTIONAL", "CENTAUR_EVIDENCE_REQUIRED", "CENTAUR_EVIDENCE_MAX_AGE"]);
  });

  it("blocks a pair outside the allowlist", () => {
    const result = evaluate({ ...intent, Symbol: "ETH/USD" }, basePolicy, { state: "missing" }, "2026-12-13T12:00:01.000Z", registry);
    expect(result.verdict).toBe("BLOCK");
    expect(result.checks[0].outcome).toBe("fail");
  });

  it("uses evidence fallback when required evidence is missing", () => {
    const policy = { ...basePolicy, rules: { ...basePolicy.rules, CENTAUR_EVIDENCE_REQUIRED: { enabled: true } } };
    const result = evaluate(intent, policy, { state: "missing" }, "2026-12-13T12:00:01.000Z", registry);
    expect(result.verdict).toBe("HOLD");
    expect(result.freshness.fallbackApplied).toBe("HOLD");
  });

  it("treats stale evidence at the exact boundary as fresh", () => {
    const policy = { ...basePolicy, rules: { ...basePolicy.rules, CENTAUR_EVIDENCE_REQUIRED: { enabled: true }, CENTAUR_EVIDENCE_MAX_AGE: { enabled: true, maxAgeSeconds: 60 } } };
    const result = evaluate(intent, policy, { state: "present", observedAt: "2026-12-13T11:59:01.000Z" }, "2026-12-13T12:00:01.000Z", registry);
    expect(result.freshness.state).toBe("fresh");
    expect(result.verdict).toBe("ALLOW");
  });

  it("treats missing evidence age as unknown and applies fallback", () => {
    const policy = { ...basePolicy, rules: { ...basePolicy.rules, CENTAUR_EVIDENCE_REQUIRED: { enabled: true }, CENTAUR_EVIDENCE_MAX_AGE: { enabled: true, maxAgeSeconds: 60 } } };
    const result = evaluate(intent, policy, { state: "present" }, "2026-12-13T12:00:01.000Z", registry);
    expect(result.freshness.state).toBe("missing");
    expect(result.verdict).toBe("HOLD");
  });
});
