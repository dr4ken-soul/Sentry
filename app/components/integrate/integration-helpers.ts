export type AgentRequestBody = {
  mode: "agent";
  policyId: string;
  intent: {
    schema: "FIX.4.4:NewOrderSingle@JSONv1";
    header: { MsgType: "D" };
    ClOrdID: string;
    Symbol: string;
    Side: "1" | "2";
    TransactTime: string;
    OrderQty: string;
    OrdType: "1" | "2";
    Price?: string;
    TimeInForce: "0" | "1" | "3" | "4";
  };
};

export function buildAgentRequestBody(policyId: string): AgentRequestBody {
  return {
    mode: "agent",
    policyId,
    intent: {
      schema: "FIX.4.4:NewOrderSingle@JSONv1",
      header: { MsgType: "D" },
      ClOrdID: "protocol-example-only",
      Symbol: "BTC/USD",
      Side: "1",
      TransactTime: "2026-01-01T00:00:00.000Z",
      OrderQty: "0.5",
      OrdType: "2",
      Price: "60000",
      TimeInForce: "0",
    },
  };
}

export function buildIntegrationExample(policyId = "<YOUR_POLICY_ID>"): string {
  const body = buildAgentRequestBody(policyId);
  return [
    `curl <SENTRY_DEPLOYMENT_ORIGIN>/api/v1/evaluate \\`,
    `  -H "Authorization: Bearer <AGENT_CREDENTIAL>" \\`,
    `  -H "Content-Type: application/json" \\`,
    `  --data '${JSON.stringify(body)}'`,
  ].join("\n");
}

export function buildIntegrationResponseExample(): string {
  return JSON.stringify({
    verdict: "ALLOW | HOLD | BLOCK",
    checks: [{ checkId: "<CHECK_ID>", outcome: "pass | fail | unknown | not_applicable", reason: "<REASON>" }],
    freshness: { state: "fresh | stale | missing | partial | unavailable | denied | rate_limited | incomplete", fallbackApplied: "ALLOW | HOLD | BLOCK" },
    evidence: [],
    explanation: { status: "not_requested | available | unavailable" },
    pairRegistry: { version: "<REGISTRY_VERSION>", source: "Sentry approved registry", reviewedAt: "<REVIEW_TIMESTAMP>" },
    runId: "<RUN_ID>",
    mode: "agent",
    policyVersion: 1,
    sourceStatus: "<SOURCE_STATUS>",
  }, null, 2);
}

type ClipboardWriter = { writeText: (text: string) => Promise<void> };

export async function copyCredential(
  credential: string,
  clipboard: ClipboardWriter | undefined = typeof navigator === "undefined" ? undefined : navigator.clipboard,
): Promise<{ ok: true } | { ok: false; reason: "unavailable" | "blocked" }> {
  if (!clipboard || typeof clipboard.writeText !== "function") return { ok: false, reason: "unavailable" };
  try {
    await clipboard.writeText(credential);
    return { ok: true };
  } catch {
    return { ok: false, reason: "blocked" };
  }
}
