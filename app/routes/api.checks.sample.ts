import type { Route } from "./+types/api.checks.sample";
import { parseIntent, readJsonBody } from "~/lib/validation";
import { evaluate, createPendingRun, anonymousIdentity } from "~/lib/evaluator";
import { samplePolicy } from "~/lib/policy";
import { sampleEvidence } from "~/lib/sample";
import { repository } from "~/lib/persistence";
import { ownerIdFromSession } from "~/lib/session.server";
import { consumeRateLimit, rateLimitConfig, requestKey } from "~/lib/rate-limit";
const sampleRegistry = { version: "sample-fixture-v1", source: "sample fixture" as const, reviewedAt: new Date().toISOString() };
async function resolvePolicy(request: Request, policyId: string) { if (policyId === samplePolicy.id) return samplePolicy; const owner = await ownerIdFromSession(request); if (!owner) return null; const stored = await repository.getPolicy(owner, policyId); return stored?.policy ?? null; }
export async function action({ request }: Route.ActionArgs) {
  try {
    const body = await readJsonBody(request) as { intent?: unknown; policyId?: string; save?: boolean };
    const limits = rateLimitConfig(); const limit = consumeRateLimit(`sample:${requestKey(request)}`, limits.sampleMax, limits.windowMs);
    if (!limit.allowed) return Response.json({ error: "Rate limit exceeded" }, { status: 429, headers: { "retry-after": String(limit.retryAfterSeconds), "cache-control": "no-store" } });
    const intent = parseIntent(body.intent);
    if (!body.policyId) return Response.json({ error: "A policy selection is required" }, { status: 400 });
    const policy = await resolvePolicy(request, body.policyId);
    if (!policy) return Response.json({ error: "The selected policy is not available to this caller" }, { status: 403 });
    const result = evaluate(intent, policy, sampleEvidence, new Date().toISOString(), sampleRegistry);
    const owner = await ownerIdFromSession(request); const identity = anonymousIdentity(request);
    const pendingRun = createPendingRun(result, { intent, policyVersion: policy.version, fallbackApplied: result.freshness.fallbackApplied }, owner ?? undefined, owner ? undefined : identity.id);
    const headers = new Headers({ "cache-control": "no-store" }); if (identity.setCookie) headers.set("set-cookie", identity.setCookie);
    if (body.save) { if (!owner) return Response.json({ error: "Authentication required" }, { status: 401 }); const run = await repository.createRun(owner, result, { intent, policyVersion: policy.version, fallbackApplied: result.freshness.fallbackApplied }); return Response.json({ ...result, mode: "sample", policyId: policy.id, policyVersion: policy.version, runId: run.id, pendingRunId: pendingRun.id, saved: true }, { status: 201, headers }); }
    return Response.json({ ...result, mode: "sample", policyId: policy.id, policyVersion: policy.version, pendingRunId: pendingRun.id }, { headers });
  } catch (e) { return Response.json({ error: e instanceof Error ? e.message : "Invalid request" }, { status: e instanceof Error && e.message === "Request body is too large" ? 413 : 400 }); }
}
export async function loader() { return Response.json({ error: "Method not allowed" }, { status: 405, headers: { allow: "POST" } }); }
