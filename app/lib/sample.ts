import type { TradeIntent } from "./types";
import { APPROVED_FIX_SCHEMA_ID } from "./schema-identifier";
export const sampleIntent: TradeIntent={schema:APPROVED_FIX_SCHEMA_ID,header:{MsgType:"D"},ClOrdID:"demo-1",Symbol:"BTC/USD",Side:"1",TransactTime:"2026-12-13T12:00:00.000Z",OrderQty:"0.5",OrdType:"2",Price:"60000",TimeInForce:"0"};
export const sampleEvidence={state:"present" as const,observedAt:"2026-12-13T12:00:00.000Z"};
