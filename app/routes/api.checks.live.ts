import type { Route } from "./+types/api.checks.live";
import { parseIntent, readJsonBody } from "~/lib/validation";
import { evaluate, resolveApprovedPairRegistry, createPendingRun } from "~/lib/evaluator";
import { samplePolicy } from "~/lib/policy";
import { resolveCentaurEvidence } from "~/lib/centaur";
import { resolveCentaurAccess } from "~/lib/centaur-access";
import { repository } from "~/lib/persistence";
import { ownerIdFromSession } from "~/lib/session.server";
import { consumeRateLimit, rateLimitConfig, requestKey } from "~/lib/rate-limit";
export function liveAccessConfigured(env: NodeJS.ProcessEnv = process.env) { return resolveCentaurAccess(env).allowed; }
async function resolvePolicy(request: Request, policyId: string) { if (policyId === samplePolicy.id) return samplePolicy; const owner = await ownerIdFromSession(request); if (!owner) return null; const stored = await repository.getPolicy(owner, policyId); return stored?.policy ?? null; }
export async function action({ request }: Route.ActionArgs) {
  try {
    const body = await readJsonBody(request) as { intent?: unknown; policyId?: string; save?: boolean };
    const limits = rateLimitConfig(); const limit = consumeRateLimit(`live:${requestKey(request)}`, limits.liveMax, limits.windowMs);
    if (!limit.allowed) return Response.json({ error: "Rate limit exceeded" }, { status: 429, headers: { "retry-after": String(limit.retryAfterSeconds), "cache-control": "no-store" } });
    const intent = parseIntent(body.intent);
    if (!body.policyId) return Response.json({ error: "A policy selection is required" }, { status: 400 });
    const policy = await resolvePolicy(request, body.policyId);
    if (!policy) return Response.json({ error: "The selected policy is not available to this caller" }, { status: 403 });
    const liveAccess = resolveCentaurAccess(process.env);
    if (!liveAccess.allowed) return Response.json({ error: "Live Centaur access is unavailable", mode: "live", policyId: policy.id, policyVersion: policy.version, liveAvailable: false, sourceStatus: "unavailable", reason: `Live Centaur access is unavailable until the operator confirms credentials, enablement, account access, licence and terms. Missing: ${liveAccess.missing.join(", ")}.` }, { status: 503, headers: { "cache-control": "no-store" } });
    const pairRegistry = resolveApprovedPairRegistry();
    if (!pairRegistry) return Response.json({ error: "Approved pair registry is unavailable", mode: "live", policyId: policy.id, policyVersion: policy.version, liveAvailable: true, sourceStatus: "unavailable", reason: "The maintained Sentry-approved pair registry is unavailable, so a live assessment cannot be evaluated." }, { status: 503, headers: { "cache-control": "no-store" } });
    const evidence = await resolveCentaurEvidence({ apiKey: process.env.CENTAUR_API_KEY!, liveEnabled: true, assetRef: intent.Symbol.split("/")[0] });
    const result = evaluate(intent, policy, evidence, new Date().toISOString(), pairRegistry);
    const owner = await ownerIdFromSession(request); const pendingRun = createPendingRun(result, { intent, policyVersion: policy.version, fallbackApplied: result.freshness.fallbackApplied }, owner ?? undefined);
    if (body.save) { if (!owner) return Response.json({ error: "Authentication required" }, { status: 401 }); const run = await repository.createRun(owner, result, { intent, policyVersion: policy.version, fallbackApplied: result.freshness.fallbackApplied }); return Response.json({ ...result, mode: "live", policyId: policy.id, policyVersion: policy.version, liveAvailable: true, sourceStatus: evidence.state, runId: run.id, pendingRunId: pendingRun.id, saved: true }, { status: 201, headers: { "cache-control": "no-store" } }); }
    const unavailable = evidence.state !== "present" && evidence.state !== "partial"; const status = unavailable ? 503 : 200;
    return Response.json({ ...result, mode: "live", policyId: policy.id, policyVersion: policy.version, liveAvailable: true, sourceStatus: evidence.state, pendingRunId: pendingRun.id, reason: unavailable ? "Centaur evidence is not currently available." : undefined }, { status, headers: { "cache-control": "no-store" } });
  } catch (e) { return Response.json({ error: e instanceof Error ? e.message : "Invalid request" }, { status: e instanceof Error && e.message === "Request body is too large" ? 413 : 400 }); }
}
export async function loader() { return Response.json({ error: "Method not allowed" }, { status: 405, headers: { allow: "POST" } }); }
