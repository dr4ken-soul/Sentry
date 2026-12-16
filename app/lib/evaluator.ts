import type { EvaluationResult, EvidenceState, Policy, TradeIntent, Verdict } from "./types";
import { repository, type RunMetadata } from "./persistence";

const DECIMAL = /^(0|[1-9]\d*)(\.\d+)?$/;
export function normalizeSymbol(value: string) {
  const parts = value.trim().toUpperCase().split("/");
  if (parts.length !== 2 || parts.some(p => !p)) throw new Error("Symbol must be BASE/QUOTE");
  return parts.join("/");
}
function decimal(value: string) { if (!DECIMAL.test(value)) throw new Error("Invalid decimal"); const [whole, frac=""] = value.split("."); return { whole, frac }; }
function cmp(a: string, b: string) { const x=decimal(a), y=decimal(b); return x.whole.length-y.whole.length || x.whole.localeCompare(y.whole) || x.frac.padEnd(y.frac.length,"0").localeCompare(y.frac.padEnd(x.frac.length,"0")); }
function mul(a: string, b: string) { const x=decimal(a), y=decimal(b); const xa=BigInt(x.whole+x.frac), ya=BigInt(y.whole+y.frac); const scale=x.frac.length+y.frac.length; const v=xa*ya; const s=v.toString().padStart(scale+1,"0"); return `${s.slice(0,-scale)}.${s.slice(-scale)}`.replace(/0+$/,"").replace(/\.$/,""); }
function ageSeconds(from: string, to: string) { const a=Date.parse(from), b=Date.parse(to); if (!Number.isFinite(a)||!Number.isFinite(b)||b<a) return undefined; return Math.floor((b-a)/1000); }
function configuredRule(rule: {enabled:boolean}, value: unknown) { return rule.enabled && (value === undefined || value === null || (Array.isArray(value) && value.length === 0)); }

export interface EvaluationContext {
  version: string;
  source: "sample fixture" | "Sentry approved registry";
  reviewedAt: string;
}

export interface PairRegistryEnvironment {
  SENTRY_PAIR_REGISTRY_VERSION?: string;
  SENTRY_PAIR_REGISTRY_REVIEWED_AT?: string;
  SENTRY_PAIR_REGISTRY_REVIEW_STATUS?: string;
}

/** Resolves maintained Sentry registry metadata without inventing facts. */
/** The registry provenance now lives in the maintained registry module. */
export { resolveApprovedPairRegistry } from "./approved-pair-registry";
import { isApprovedPair } from "./approved-pair-registry";

export function evaluate(
  intent: TradeIntent,
  policy: Policy,
  evidence: { state: EvidenceState; observedAt?: string; references?: EvaluationResult["evidence"] },
  evaluationTime: string,
  pairRegistry?: EvaluationContext,
): EvaluationResult {
  if (!pairRegistry) throw new Error("An explicit pair-registry context is required");
  const checks: EvaluationResult["checks"]=[]; const symbol=normalizeSymbol(intent.Symbol); const r=policy.rules;
  const pairRule=r.PAIR_ALLOWLIST;
  const pairMissing=configuredRule(pairRule,pairRule.allowedPairs);
  // The maintained approved registry is consulted independently of the
  // owner's policy list: a pair the policy allows but the registry does not
  // carry is still rejected.
  const inRegistry=isApprovedPair(symbol);
  const inPolicy=(pairRule.allowedPairs??[]).map(normalizeSymbol).includes(symbol);
  const pair=!pairRule.enabled?"not_applicable":pairMissing?"unknown":!inPolicy?"fail":!inRegistry?"fail":"pass";
  const pairReason=pairRule.enabled
    ? pairMissing
      ? "Pair allowlist has no configured pairs"
      : !inRegistry
        ? `${symbol} is not in the maintained approved registry`
        : !inPolicy
          ? `${symbol} is not in the approved pair set`
          : `${symbol} is in the approved pair set`
    : "Rule is not enabled";
  checks.push({checkId:"PAIR_ALLOWLIST",outcome:pair,reason:pairReason});
  const sideRule=r.SIDE_ALLOWLIST, sideMissing=configuredRule(sideRule,sideRule.allowedSides);
  const side=!sideRule.enabled?"not_applicable":sideMissing?"unknown":!(sideRule.allowedSides??[]).includes(intent.Side)?"fail":"pass";
  checks.push({checkId:"SIDE_ALLOWLIST",outcome:side,reason:sideRule.enabled?(sideMissing?"Side allowlist has no configured sides":side==="fail"?"Side is not allowed":"Side is allowed"):"Rule is not enabled"});
  const ordRule=r.ORDER_TYPE_ALLOWLIST, ordMissing=configuredRule(ordRule,ordRule.allowedOrderTypes);
  const ord=!ordRule.enabled?"not_applicable":ordMissing?"unknown":!(ordRule.allowedOrderTypes??[]).includes(intent.OrdType)?"fail":"pass";
  checks.push({checkId:"ORDER_TYPE_ALLOWLIST",outcome:ord,reason:ordRule.enabled?(ordMissing?"Order type allowlist has no configured order types":ord==="fail"?"Order type is not allowed":"Order type is allowed"):"Rule is not enabled"});
  const qtyRule=r.MAX_BASE_QTY, qtyMissing=configuredRule(qtyRule,qtyRule.maxBaseQty);
  const qty=qtyRule.enabled&&!qtyMissing&&cmp(intent.OrderQty,qtyRule.maxBaseQty!)>0;
  checks.push({checkId:"MAX_BASE_QTY",outcome:!qtyRule.enabled?"not_applicable":qtyMissing?"unknown":qty?"fail":"pass",reason:!qtyRule.enabled?"Rule is not enabled":qtyMissing?"Maximum base quantity is not configured":qty?"OrderQty exceeds the configured maximum":"OrderQty is within the configured maximum"});
  let notional: string|undefined; if(intent.OrdType==="2"&&intent.Price) notional=mul(intent.OrderQty,intent.Price);
  const notionalRule=r.MAX_LIMIT_NOTIONAL, notionalMissing=configuredRule(notionalRule,notionalRule.maxLimitNotional);
  const cap=notionalRule.enabled&&intent.OrdType==="2"&&!notionalMissing&&notional?cmp(notional,notionalRule.maxLimitNotional!)>0:false;
  checks.push({checkId:"MAX_LIMIT_NOTIONAL",outcome:!notionalRule.enabled||intent.OrdType!=="2"?"not_applicable":notionalMissing?"unknown":cap?"fail":"pass",reason:intent.OrdType!=="2"?"Not applicable to market orders":!notionalRule.enabled?"Rule is not enabled":notionalMissing?"Maximum limit notional is not configured":cap?`Limit notional ${notional} exceeds the configured cap`:`Limit notional ${notional} is within the configured cap`});

  let freshness: EvaluationResult["freshness"]={state:evidence.state==="present"?"present":evidence.state};
  if(r.CENTAUR_EVIDENCE_MAX_AGE.enabled&&r.CENTAUR_EVIDENCE_MAX_AGE.maxAgeSeconds) {
    const age=evidence.observedAt?ageSeconds(evidence.observedAt,evaluationTime):undefined;
    freshness=age===undefined?{state:"missing"}:{state:age<=r.CENTAUR_EVIDENCE_MAX_AGE.maxAgeSeconds?"fresh":"stale",observedAt:evidence.observedAt,ageSeconds:age,maxAgeApplied:r.CENTAUR_EVIDENCE_MAX_AGE.maxAgeSeconds};
  }
  let fallbackApplied: Verdict|undefined;
  if(r.CENTAUR_EVIDENCE_REQUIRED.enabled&&evidence.state!=="present") fallbackApplied=policy.evidenceFallback;
  if(r.CENTAUR_EVIDENCE_MAX_AGE.enabled&&!r.CENTAUR_EVIDENCE_MAX_AGE.maxAgeSeconds) fallbackApplied=policy.evidenceFallback;
  else if(r.CENTAUR_EVIDENCE_MAX_AGE.enabled&&(freshness.state==="stale"||freshness.state==="missing")) fallbackApplied=policy.evidenceFallback;
  if(fallbackApplied) freshness={...freshness,fallbackApplied};

  const requiredOutcome=!r.CENTAUR_EVIDENCE_REQUIRED.enabled?"not_applicable":evidence.state==="present"?"pass":"unknown";
  checks.push({checkId:"CENTAUR_EVIDENCE_REQUIRED",outcome:requiredOutcome,reason:!r.CENTAUR_EVIDENCE_REQUIRED.enabled?"Rule is not enabled":evidence.state==="present"?"Required evidence is present":"Required evidence is unresolved; fallback applied"});
  const ageOutcome=!r.CENTAUR_EVIDENCE_MAX_AGE.enabled?"not_applicable":!r.CENTAUR_EVIDENCE_MAX_AGE.maxAgeSeconds?"unknown":freshness.state==="fresh"?"pass":"unknown";
  checks.push({checkId:"CENTAUR_EVIDENCE_MAX_AGE",outcome:ageOutcome,reason:!r.CENTAUR_EVIDENCE_MAX_AGE.enabled?"Rule is not enabled":!r.CENTAUR_EVIDENCE_MAX_AGE.maxAgeSeconds?"Maximum evidence age is not configured":freshness.state==="fresh"?"Evidence age is within the configured maximum":freshness.state==="stale"?"Evidence is stale; fallback applied":"Evidence age is unknown; fallback applied"});

  let verdict:Verdict="ALLOW";
  if(checks.some(c=>c.outcome==="fail")) verdict="BLOCK";
  else if(fallbackApplied==="BLOCK") verdict="BLOCK";
  else if(fallbackApplied==="HOLD") verdict="HOLD";
  else if(fallbackApplied==="ALLOW") { const nonEvidenceUnknown=checks.some(c=>c.outcome==="unknown"&&c.checkId!=="CENTAUR_EVIDENCE_REQUIRED"&&c.checkId!=="CENTAUR_EVIDENCE_MAX_AGE"); verdict=nonEvidenceUnknown?"HOLD":"ALLOW"; }
  else if(checks.some(c=>c.outcome==="unknown")) verdict="HOLD";
  return {runId:crypto.randomUUID(),verdict,checks,freshness,evidence:evidence.references??(evidence.state==="present"?[{sourceType:"SAMPLE DATA",sourceAt:evidence.observedAt,attribution:"Synthetic Sentry fixture"}]:[]),explanation:{status:"not_requested"},pairRegistry};
}

export interface PendingRun {
  id: string;
  anonymousId?: string;
  ownerId?: string;
  result: EvaluationResult;
  metadata: RunMetadata;
  createdAt: string;
}

const pending = new Map<string, PendingRun>();
const ANONYMOUS_COOKIE = "sentry_pending_identity";

function cookieValue(request: Request, name: string): string | undefined {
  for (const cookie of request.headers.get("cookie")?.split(";") ?? []) {
    const [key, ...rest] = cookie.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return undefined;
}

export function anonymousIdentity(request: Request): { id: string; setCookie?: string } {
  const existing = cookieValue(request, ANONYMOUS_COOKIE);
  if (existing) return { id: existing };
  const id = crypto.randomUUID();
  return { id, setCookie: `${ANONYMOUS_COOKIE}=${encodeURIComponent(id)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400` };
}

export function createPendingRun(result: EvaluationResult, metadata: RunMetadata, ownerId?: string, anonymousId?: string): PendingRun {
  const record: PendingRun = { id: crypto.randomUUID(), ownerId, anonymousId, result, metadata, createdAt: new Date().toISOString() };
  pending.set(record.id, record);
  return record;
}

export function getPendingRun(id: string): PendingRun | undefined {
  return pending.get(id);
}

export async function promotePendingRun(id: string, ownerId: string, request: Request) {
  const record = pending.get(id);
  if (!record) return null;
  const sameOwner = record.ownerId === ownerId;
  const sameAnonymousSession = !record.ownerId && record.anonymousId === cookieValue(request, ANONYMOUS_COOKIE);
  if (!sameOwner && !sameAnonymousSession) return null;
  const run = await repository.createRun(ownerId, record.result, record.metadata);
  pending.delete(id);
  return run;
}
