export { agentRequestSchema, agentResponseSchema } from "../../lib/agent-contract";
export type { AgentRequestBody, AgentResponseBody } from "../../lib/agent-contract";
import { agentRequestSchema, agentResponseSchema } from "../../lib/agent-contract";
import type { AgentRequestBody } from "../../lib/agent-contract";
import { APPROVED_FIX_SCHEMA_ID } from "../../lib/schema-identifier";

export function buildAgentRequestBody(policyId: string, requestId: string): AgentRequestBody {
  return agentRequestSchema.parse({
    mode: "agent",
    requestId,
    policyId,
    intent: {
      schema: APPROVED_FIX_SCHEMA_ID,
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
  });
}

export function buildIntegrationExample(policyId = "<YOUR_POLICY_ID>", requestId = "<REQUEST_ID>"): string {
  const body = buildAgentRequestBody(policyId, requestId);
  return [
    `curl <SENTRY_DEPLOYMENT_ORIGIN>/api/v1/evaluate \\`,
    `  -H "Authorization: Bearer <AGENT...IAL>" \\`,
    `  -H "Content-Type: application/json" \\`,
    `  --data '${JSON.stringify(body)}'`,
  ].join("\n");
}

export function buildIntegrationResponseExample(): string {
  const illustrative = agentResponseSchema.parse({
    verdict: "HOLD",
    checks: [{ checkId: "<CHECK_ID>", outcome: "unknown", reason: "Illustrative response only" }],
    freshness: { state: "missing", fallbackApplied: "HOLD" },
    evidence: [],
    explanation: { status: "not_requested" },
    pairRegistry: { version: "<REGISTRY_VERSION>", source: "sample fixture", reviewedAt: "<REVIEW_TIMESTAMP>" },
    runId: "<RUN_ID>",
    mode: "agent",
    ownerId: "<OWNER_ID>",
    policyVersion: 1,
    fallbackApplied: "HOLD",
    sourceStatus: "<SOURCE_STATUS>",
  });
  return JSON.stringify(illustrative, null, 2);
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
