import { describe, expect, it } from "vitest";
import { parsePolicy } from "./policy";
import { emptyPolicy } from "./policy";

describe("policy schema", () => {
  it("accepts the complete supported configuration", () => {
    const policy = {
      ...emptyPolicy("Complete"),
      evidenceFallback: "BLOCK",
      rules: {
        PAIR_ALLOWLIST: { enabled: true, allowedPairs: ["BTC/USD"] },
        SIDE_ALLOWLIST: { enabled: true, allowedSides: ["1"] },
        ORDER_TYPE_ALLOWLIST: { enabled: true, allowedOrderTypes: ["2"] },
        MAX_BASE_QTY: { enabled: true, maxBaseQty: "2.5" },
        MAX_LIMIT_NOTIONAL: { enabled: true, maxLimitNotional: "100000" },
        CENTAUR_EVIDENCE_REQUIRED: { enabled: true },
        CENTAUR_EVIDENCE_MAX_AGE: { enabled: true, maxAgeSeconds: 300 },
      },
    };
    expect(parsePolicy(policy).rules.PAIR_ALLOWLIST.allowedPairs).toEqual(["BTC/USD"]);
  });

  it("rejects enabled rules without their configured value", () => {
    const policy = emptyPolicy("Inconsistent");
    policy.rules.PAIR_ALLOWLIST.enabled = true;
    expect(() => parsePolicy(policy)).toThrow();
  });

  it("rejects zero, invalid values and unreasonable age", () => {
    const policy = emptyPolicy("Bad");
    policy.rules.MAX_BASE_QTY = { enabled: true, maxBaseQty: "0.0" };
    expect(() => parsePolicy(policy)).toThrow();
    policy.rules.MAX_BASE_QTY = { enabled: true, maxBaseQty: "1" };
    policy.rules.CENTAUR_EVIDENCE_MAX_AGE = { enabled: true, maxAgeSeconds: 0 };
    expect(() => parsePolicy(policy)).toThrow();
  });
});
