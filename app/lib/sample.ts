import type { TradeIntent } from "./types";
export const sampleIntent: TradeIntent={schema:"FIX.4.4:NewOrderSingle@JSONv1",header:{MsgType:"D"},ClOrdID:"demo-1",Symbol:"BTC/USD",Side:"1",TransactTime:"2026-12-13T12:00:00.000Z",OrderQty:"0.5",OrdType:"2",Price:"60000",TimeInForce:"0"};
export const sampleEvidence={state:"present" as const,observedAt:"2026-12-13T12:00:00.000Z"};
