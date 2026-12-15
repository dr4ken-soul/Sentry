export type Verdict = "ALLOW" | "HOLD" | "BLOCK";
export type CheckOutcome = "pass" | "fail" | "unknown" | "not_applicable";
export type EvidenceState = "present" | "missing" | "unavailable" | "denied" | "partial" | "rate_limited" | "incomplete";
export type FreshnessState = "present" | "fresh" | "stale" | "missing" | "partial" | "unavailable" | "denied" | "rate_limited" | "incomplete";

export interface TradeIntent {
  schema: string;
  header: { MsgType: "D" };
  ClOrdID: string;
  Symbol: string;
  Side: "1" | "2";
  TransactTime: string;
  OrderQty: string;
  OrdType: "1" | "2";
  Price?: string;
  TimeInForce: "0" | "1" | "3" | "4";
}

export interface PolicyRules {
  PAIR_ALLOWLIST: { enabled: boolean; allowedPairs?: string[] };
  SIDE_ALLOWLIST: { enabled: boolean; allowedSides?: ("1" | "2")[] };
  ORDER_TYPE_ALLOWLIST: { enabled: boolean; allowedOrderTypes?: ("1" | "2")[] };
  MAX_BASE_QTY: { enabled: boolean; maxBaseQty?: string };
  MAX_LIMIT_NOTIONAL: { enabled: boolean; maxLimitNotional?: string };
  CENTAUR_EVIDENCE_REQUIRED: { enabled: boolean };
  CENTAUR_EVIDENCE_MAX_AGE: { enabled: boolean; maxAgeSeconds?: number };
}

export interface Policy {
  id: string;
  version: number;
  name: string;
  evidenceFallback: Verdict;
  rules: PolicyRules;
}

export interface EvaluationResult {
  runId: string;
  verdict: Verdict;
  checks: Array<{ checkId: string; outcome: CheckOutcome; reason: string }>;
  freshness: {
    state: FreshnessState;
    observedAt?: string;
    ageSeconds?: number;
    maxAgeApplied?: number;
    fallbackApplied?: Verdict;
  };
  evidence: Array<{ sourceType: string; sourceId?: string; url?: string; attribution?: string; sourceAt?: string }>;
  explanation: { status: "not_requested" | "available" | "unavailable"; text?: string };
  pairRegistry: { version: string; source: "sample fixture" | "Sentry approved registry"; reviewedAt: string };
}
