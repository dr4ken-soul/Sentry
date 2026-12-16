import { describe, expect, it } from "vitest";
import { parseIntent } from "./validation";
import { evaluate } from "./evaluator";
import { samplePolicy } from "./policy";
import { sampleEvidence } from "./sample";

describe("public contracts", () => {
  it("rejects unsupported FIX fields and market price", () => {
    const intent = { schema:"FIX.Latest:NewOrderSingle@JSONv1", header:{MsgType:"D"}, ClOrdID:"x", Symbol:"BTC/USD", Side:"1", TransactTime:new Date().toISOString(), OrderQty:"1", OrdType:"1", Price:"1", TimeInForce:"0", venue:"binance" };
    expect(() => parseIntent(intent)).toThrow();
  });
  it("normalizes pair casing without changing quote currency", () => {
    const intent = parseIntent({ schema:"FIX.Latest:NewOrderSingle@JSONv1", header:{MsgType:"D"}, ClOrdID:"x", Symbol:" btc/usdt ", Side:"1", TransactTime:new Date().toISOString(), OrderQty:"1", OrdType:"1", TimeInForce:"0" });
    expect(intent.Symbol).toBe("BTC/USDT");
  });
  it("returns all seven rules in stable order", () => {
    const intent = parseIntent({ schema:"FIX.Latest:NewOrderSingle@JSONv1", header:{MsgType:"D"}, ClOrdID:"x", Symbol:"BTC/USD", Side:"1", TransactTime:new Date().toISOString(), OrderQty:"1", OrdType:"1", TimeInForce:"0" });
    const result = evaluate(intent, samplePolicy, sampleEvidence, "2026-12-13T12:00:01.000Z", { version: "sample-fixture-v1", source: "sample fixture", reviewedAt: "2026-12-13T12:00:00.000Z" });
    expect(result.checks.map(c => c.checkId)).toEqual(["PAIR_ALLOWLIST","SIDE_ALLOWLIST","ORDER_TYPE_ALLOWLIST","MAX_BASE_QTY","MAX_LIMIT_NOTIONAL","CENTAUR_EVIDENCE_REQUIRED","CENTAUR_EVIDENCE_MAX_AGE"]);
  });
});
