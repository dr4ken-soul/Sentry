import { z } from "zod";
import { APPROVED_FIX_SCHEMA_ID } from "./schema-identifier";
const positiveDecimal = z.string().regex(/^(?:0|[1-9]\d*)(?:\.\d+)?$/, "positive exact decimal").refine(v => !/^0(?:\.0*)?$/.test(v), "must be greater than zero").refine(v => v.length <= 64, "decimal is too long").refine(v => (v.split(".")[1]?.length ?? 0) <= 24, "decimal precision is too high").refine(v => BigInt(v.split(".")[0]) <= 10n ** 30n, "decimal magnitude is too large");
export const intentSchema = z.object({
  schema: z.literal(APPROVED_FIX_SCHEMA_ID),
  header: z.object({ MsgType: z.literal("D") }).strict(),
  ClOrdID: z.string().min(1).max(64),
  Symbol: z.string().regex(/^\s*[A-Za-z0-9]{1,32}\/[A-Za-z0-9]{1,32}\s*$/),
  Side: z.enum(["1", "2"]),
  TransactTime: z.iso.datetime(),
  OrderQty: positiveDecimal,
  OrdType: z.enum(["1", "2"]),
  Price: positiveDecimal.optional(),
  TimeInForce: z.enum(["0", "1", "3", "4"]),
}).strict().transform((value) => ({ ...value, Symbol: value.Symbol.trim().toUpperCase() })).superRefine((v, ctx) => {
  if (v.OrdType === "2" && !v.Price) ctx.addIssue({ code: "custom", path: ["Price"], message: "Price is required for Limit orders" });
  if (v.OrdType === "1" && v.Price) ctx.addIssue({ code: "custom", path: ["Price"], message: "Price is not accepted for Market orders" });
});
export function parseIntent(input: unknown) { return intentSchema.parse(input); }
export const MAX_REQUEST_BODY_BYTES = 32_768;
export async function readJsonBody(request: Request, maxBytes = MAX_REQUEST_BODY_BYTES): Promise<unknown> {
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > maxBytes) throw new Error("Request body is too large");
  return JSON.parse(text);
}
