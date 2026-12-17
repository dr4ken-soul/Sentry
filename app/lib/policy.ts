import { z } from "zod";
import type { Policy } from "./types";

const positiveDecimal = z.string().regex(/^(?:0|[1-9]\d*)(?:\.\d+)?$/).refine(v => !/^0(?:\.0*)?$/.test(v), "must be greater than zero").refine(v => v.length <= 64).refine(v => (v.split(".")[1]?.length ?? 0) <= 24).refine(v => BigInt(v.split(".")[0]) <= 10n ** 30n);
const pair = z.string().regex(/^[A-Za-z0-9]{1,32}\/[A-Za-z0-9]{1,32}$/).transform(v => v.toUpperCase());
const rule = <T extends z.ZodObject<any>>(schema: T) => z.object({ enabled: z.boolean() }).extend(schema.shape).superRefine((v, ctx) => { if (v.enabled && Object.keys(v).filter((key)=>key!=="enabled").length>0) { const values = Object.entries(v).filter(([key]) => key !== "enabled").map(([,value]) => value); if (values.length > 0 && values.some(value => value === undefined || (Array.isArray(value) && value.length === 0))) ctx.addIssue({ code: "custom", message: "Enabled rules require configured values" }); } });

export const policySchema = z.object({
  id: z.string().min(1).max(128), version: z.number().int().positive(), name: z.string().min(1).max(120),
  evidenceFallback: z.enum(["ALLOW", "HOLD", "BLOCK"]),
  rules: z.object({
    PAIR_ALLOWLIST: rule(z.object({ allowedPairs: z.array(pair).min(1).max(500).optional() })),
    SIDE_ALLOWLIST: rule(z.object({ allowedSides: z.array(z.enum(["1", "2"])).min(1).max(2).optional() })),
    ORDER_TYPE_ALLOWLIST: rule(z.object({ allowedOrderTypes: z.array(z.enum(["1", "2"])).min(1).max(2).optional() })),
    MAX_BASE_QTY: rule(z.object({ maxBaseQty: positiveDecimal.optional() })),
    MAX_LIMIT_NOTIONAL: rule(z.object({ maxLimitNotional: positiveDecimal.optional() })),
    CENTAUR_EVIDENCE_REQUIRED: rule(z.object({})),
    CENTAUR_EVIDENCE_MAX_AGE: rule(z.object({ maxAgeSeconds: z.number().int().positive().max(31_536_000).optional() })),
  }).strict(),
}).strict().superRefine((p, ctx) => { const rules=p.rules as Record<string,Record<string,unknown>>; for (const [id,rule] of Object.entries(rules)) { if (rule.enabled) { const expected = id==="PAIR_ALLOWLIST"?"allowedPairs":id==="SIDE_ALLOWLIST"?"allowedSides":id==="ORDER_TYPE_ALLOWLIST"?"allowedOrderTypes":id==="MAX_BASE_QTY"?"maxBaseQty":id==="MAX_LIMIT_NOTIONAL"?"maxLimitNotional":id==="CENTAUR_EVIDENCE_MAX_AGE"?"maxAgeSeconds":null; if (expected && (rule[expected]===undefined || (Array.isArray(rule[expected])&&rule[expected].length===0))) ctx.addIssue({code:"custom",path:["rules",id,expected],message:"Enabled rules require configured values"}); } } });
export function parsePolicy(input: unknown): Policy { return policySchema.parse(input) as Policy; }

export const samplePolicy: Policy = {
  id: "sample-demo-v1", version: 1, name: "Public sample policy", evidenceFallback: "HOLD",
  rules: { PAIR_ALLOWLIST: { enabled: true, allowedPairs: ["BTC/USD", "ETH/USD"] }, SIDE_ALLOWLIST: { enabled: false }, ORDER_TYPE_ALLOWLIST: { enabled: false }, MAX_BASE_QTY: { enabled: false }, MAX_LIMIT_NOTIONAL: { enabled: false }, CENTAUR_EVIDENCE_REQUIRED: { enabled: true }, CENTAUR_EVIDENCE_MAX_AGE: { enabled: false } },
};
export const livePolicy: Policy = {
  id: "live-centaur-v1", version: 1, name: "Public live Centaur policy", evidenceFallback: "HOLD",
  rules: { PAIR_ALLOWLIST: { enabled: true, allowedPairs: ["BTC/USD", "ETH/USD"] }, SIDE_ALLOWLIST: { enabled: false }, ORDER_TYPE_ALLOWLIST: { enabled: false }, MAX_BASE_QTY: { enabled: false }, MAX_LIMIT_NOTIONAL: { enabled: false }, CENTAUR_EVIDENCE_REQUIRED: { enabled: true }, CENTAUR_EVIDENCE_MAX_AGE: { enabled: false } },
};
export function emptyPolicy(name: string): Policy {
  return { id: crypto.randomUUID(), version: 1, name, evidenceFallback: "HOLD", rules: { PAIR_ALLOWLIST: { enabled: false }, SIDE_ALLOWLIST: { enabled: false }, ORDER_TYPE_ALLOWLIST: { enabled: false }, MAX_BASE_QTY: { enabled: false }, MAX_LIMIT_NOTIONAL: { enabled: false }, CENTAUR_EVIDENCE_REQUIRED: { enabled: false }, CENTAUR_EVIDENCE_MAX_AGE: { enabled: false } } };
}
