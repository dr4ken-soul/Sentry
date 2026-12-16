import { describe, expect, it } from "vitest";
import { InMemoryRepository } from "./persistence";
import type { TradeIntent } from "./types";
const intent: TradeIntent = { schema: "FIX.Latest:NewOrderSingle@JSONv1", header: { MsgType: "D" }, ClOrdID: "x", Symbol: "BTC/USD", Side: "1", TransactTime: "2026-01-01T00:00:00.000Z", OrderQty: "1", OrdType: "2", Price: "1", TimeInForce: "0" };
describe("stored run provenance", () => {
  it("persists intent, policy version and truthful fallback", async () => {
    const repo = new InMemoryRepository();
    const run = await repo.createRun("owner", { runId: "r", verdict: "HOLD", checks: [], freshness: { state: "missing", fallbackApplied: "HOLD" }, evidence: [], explanation: { status: "not_requested" }, pairRegistry: { version: "v", source: "sample fixture", reviewedAt: "2026-01-01" } }, { intent, policyVersion: 4, fallbackApplied: "HOLD" });
    expect(run.intent?.Symbol).toBe("BTC/USD");
    expect(run.policyVersion).toBe(4);
    expect(run.fallbackApplied).toBe("HOLD");
  });
});
