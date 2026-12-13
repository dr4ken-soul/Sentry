import type { Policy } from "./types";

/**
 * Public demo-only policy. Its values are visibly part of the SAMPLE DATA fixture,
 * not user defaults. Account policies start with every rule disabled and HOLD fallback.
 */
export const samplePolicy: Policy = {
  id: "sample-demo-v1",
  version: 1,
  name: "Public sample demo policy",
  evidenceFallback: "HOLD",
  rules: {
    PAIR_ALLOWLIST: { enabled: true, allowedPairs: ["BTC/USD", "ETH/USD"] },
    SIDE_ALLOWLIST: { enabled: false },
    ORDER_TYPE_ALLOWLIST: { enabled: false },
    MAX_BASE_QTY: { enabled: false },
    MAX_LIMIT_NOTIONAL: { enabled: false },
    CENTAUR_EVIDENCE_REQUIRED: { enabled: false },
    CENTAUR_EVIDENCE_MAX_AGE: { enabled: false },
  },
};

export function emptyPolicy(name: string): Policy {
  return {
    id: crypto.randomUUID(), version: 1, name, evidenceFallback: "HOLD",
    rules: {
      PAIR_ALLOWLIST: { enabled: false }, SIDE_ALLOWLIST: { enabled: false },
      ORDER_TYPE_ALLOWLIST: { enabled: false }, MAX_BASE_QTY: { enabled: false },
      MAX_LIMIT_NOTIONAL: { enabled: false }, CENTAUR_EVIDENCE_REQUIRED: { enabled: false },
      CENTAUR_EVIDENCE_MAX_AGE: { enabled: false },
    },
  };
}
