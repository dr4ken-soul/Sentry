import { describe, expect, it } from "vitest";
import { parseIntent } from "./validation";

const valid = {
  schema: "FIX.Latest:NewOrderSingle@JSONv1", header: { MsgType: "D" }, ClOrdID: "x",
  Symbol: "BTC/USD", Side: "1", TransactTime: "2026-12-13T12:00:00.000Z",
  OrderQty: "1", OrdType: "2", Price: "100", TimeInForce: "0",
};

describe("audited intent validation", () => {
  it.each(["0", "0.0", "0.00"])("rejects zero quantity in decimal form %s", (OrderQty) => {
    expect(() => parseIntent({ ...valid, OrderQty })).toThrow();
  });

  it.each(["0", "0.0", "0.00"])("rejects zero price in decimal form %s", (Price) => {
    expect(() => parseIntent({ ...valid, Price })).toThrow();
  });

  it("rejects excessive strings and bodies", () => {
    expect(() => parseIntent({ ...valid, ClOrdID: "x".repeat(65) })).toThrow();
    expect(() => parseIntent({ ...valid, Symbol: `A/${"B".repeat(200)}` })).toThrow();
  });

  it("rejects excessive decimal precision and magnitude", () => {
    expect(() => parseIntent({ ...valid, OrderQty: "1.000000000000000000000000000000001" })).toThrow();
    expect(() => parseIntent({ ...valid, OrderQty: "100000000000000000000000000000000000" })).toThrow();
  });
});
