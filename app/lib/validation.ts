import { z } from "zod";
const decimal = z.string().regex(/^(0|[1-9]\d*)(\.\d+)?$/, "positive exact decimal");
export const intentSchema = z.object({
  schema: z.literal("FIX.4.4:NewOrderSingle@JSONv1"),
  header: z.object({ MsgType: z.literal("D") }).strict(),
  ClOrdID: z.string().min(1).max(64),
  Symbol: z.string().regex(/^\s*[A-Za-z0-9]+\/[A-Za-z0-9]+\s*$/),
  Side: z.enum(["1", "2"]),
  TransactTime: z.iso.datetime(),
  OrderQty: decimal,
  OrdType: z.enum(["1", "2"]),
  Price: decimal.optional(),
  TimeInForce: z.enum(["0", "1", "3", "4"]),
}).strict().transform((value) => ({ ...value, Symbol: value.Symbol.trim().toUpperCase() })).superRefine((v, ctx) => {
  if (v.OrderQty === "0") ctx.addIssue({ code: "custom", path: ["OrderQty"], message: "OrderQty must be positive" });
  if (v.Price === "0") ctx.addIssue({ code: "custom", path: ["Price"], message: "Price must be positive" });
  if (v.OrdType === "2" && !v.Price) ctx.addIssue({ code: "custom", path: ["Price"], message: "Price is required for Limit orders" });
  if (v.OrdType === "1" && v.Price) ctx.addIssue({ code: "custom", path: ["Price"], message: "Price is not accepted for Market orders" });
});
export function parseIntent(input: unknown) { return intentSchema.parse(input); }
