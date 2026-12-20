import { describe, expect, it } from "vitest";
import { parseIntent } from "./validation";
import { sampleIntent } from "./sample";
import { agentRequestSchema } from "./agent-contract";
import { APPROVED_FIX_SCHEMA_ID, LEGACY_FIX_SCHEMA_ID } from "./schema-identifier";

const baseIntent = {
  header: { MsgType: "D" as const },
  ClOrdID: "schema-test",
  Symbol: "BTC/USD",
  Side: "1" as const,
  TransactTime: "2026-12-16T00:00:00.000Z",
  OrderQty: "1",
  OrdType: "1" as const,
  TimeInForce: "0" as const,
};

describe("authoritative FIX schema identifier", () => {
  it("accepts the approved FIX Latest JSON v1 profile", () => {
    expect(parseIntent({ ...baseIntent, schema: APPROVED_FIX_SCHEMA_ID }).schema).toBe(APPROVED_FIX_SCHEMA_ID);
  });

  it("rejects the obsolete FIX 4.4 identifier for new requests", () => {
    expect(() => parseIntent({ ...baseIntent, schema: LEGACY_FIX_SCHEMA_ID })).toThrow();
  });

  it("uses the same identifier in the sample and agent public contracts", () => {
    expect(sampleIntent.schema).toBe(APPROVED_FIX_SCHEMA_ID);
    expect(agentRequestSchema.parse({
      mode: "agent",
      requestId: "request-1",
      policyId: "policy-1",
      intent: { ...baseIntent, schema: APPROVED_FIX_SCHEMA_ID },
    }).intent.schema).toBe(APPROVED_FIX_SCHEMA_ID);
  });
});
