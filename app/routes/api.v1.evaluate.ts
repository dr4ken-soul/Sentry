import type { Route } from "./+types/api.v1.evaluate";
import { agentRequestSchema } from "~/lib/agent-contract";
import { evaluate, resolveApprovedPairRegistry } from "~/lib/evaluator";
import { repository } from "~/lib/persistence";
import { resolveCentaurEvidence } from "~/lib/centaur";
import { resolveCentaurAccess } from "~/lib/centaur-access";
import { readJsonBody } from "~/lib/validation";
import { consumeRateLimit, rateLimitConfig } from "~/lib/rate-limit";
import { agentScopeFromCredential } from "~/lib/agent-permissions";
import { acquireIdempotency, idempotencyKey, stableFingerprint } from "~/lib/agent-idempotency";

export async function action({ request }: Route.ActionArgs) {
  const auth = request.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return Response.json({ error: "Authentication required" }, { status: 401 });
  const raw = auth.slice("Bearer ".length).trim();
  const pepper = process.env.AGENT_CREDENTIAL_PEPPER;
  if (!raw || !pepper) return Response.json({ error: "Authentication required" }, { status: 401 });
  const owner = await repository.findOwnerByCredential(raw, pepper);
  if (!owner) return Response.json({ error: "Invalid or revoked credential" }, { status: 401 });
  const scope = agentScopeFromCredential(raw);
  if (!scope) return Response.json({ error: "Credential has no valid permission scope" }, { status: 403 });
  const limits = rateLimitConfig();
  const limit = consumeRateLimit(`agent:${owner.agentId}`, limits.agentMax, limits.windowMs);
  if (!limit.allowed) return Response.json({ error: "Rate limit exceeded" }, { status: 429, headers: { "retry-after": String(limit.retryAfterSeconds), "cache-control": "no-store" } });
  try {
    const rawBody = await readJsonBody(request);
    const requestId = typeof rawBody === "object" && rawBody !== null && "requestId" in rawBody ? String((rawBody as { requestId?: unknown }).requestId ?? "") : "";
    const schemaBody = typeof rawBody === "object" && rawBody !== null ? Object.fromEntries(Object.entries(rawBody).filter(([key]) => key !== "requestId")) : rawBody;
    const parsed = agentRequestSchema.safeParse(schemaBody);
    if (!parsed.success || !requestId) return Response.json({ error: "Agent requests require mode=agent, requestId, policyId and a valid intent" }, { status: 400 });
    const body = parsed.data;
    const intent = body.intent;
    const policies = await repository.listPolicies(owner.ownerId);
    const policy = policies.find(p => p.id === body.policyId || p.policy.id === body.policyId);
    if (!policy) return Response.json({ error: "A policy owned by this credential is required" }, { status: 403 });
    const key = idempotencyKey(owner.ownerId, owner.agentId, body.policyId, requestId);
    const fingerprint = stableFingerprint({ policyId: body.policyId, intent });
    const idempotency = await acquireIdempotency(key, fingerprint);
    const prior = idempotency.prior;
    if (prior?.conflict) { await idempotency.abandon(); return Response.json({ error: "requestId was already used with different input" }, { status: 409 }); }
    if (prior) return Response.json(prior.response as Record<string, unknown>, { headers: { "cache-control": "no-store" } });

    const liveAccess = resolveCentaurAccess(process.env);
    if (!liveAccess.allowed) return Response.json({ error: "Live Centaur access is unavailable", mode: "agent", ownerId: owner.ownerId, liveAvailable: false, sourceStatus: "unavailable", reason: `Live Centaur access is unavailable until the operator confirms credentials, enablement, account access, licence and terms. Missing: ${liveAccess.missing.join(", ")}.` }, { status: 503, headers: { "cache-control": "no-store" } });
    const pairRegistry = resolveApprovedPairRegistry();
    if (!pairRegistry) return Response.json({ error: "Approved pair registry is unavailable", mode: "agent", ownerId: owner.ownerId, liveAvailable: true, sourceStatus: "unavailable", reason: "The maintained Sentry-approved pair registry is unavailable, so a live assessment cannot be evaluated." }, { status: 503, headers: { "cache-control": "no-store" } });
    const evidence = await resolveCentaurEvidence({ apiKey: process.env.CENTAUR_API_KEY!, liveEnabled: true, assetRef: intent.Symbol.split("/")[0] });
    const result = evaluate(intent, policy.policy, evidence, new Date().toISOString(), pairRegistry);
    const run = await repository.createRun(owner.ownerId, result, { intent, policyVersion: policy.policy.version, fallbackApplied: result.freshness.fallbackApplied });
    const response = { ...result, runId: run.id, mode: "agent", ownerId: owner.ownerId, policyVersion: policy.policy.version, fallbackApplied: result.freshness.fallbackApplied, sourceStatus: evidence.state };
    await idempotency.complete(response);
    return Response.json(response, { headers: { "cache-control": "no-store" } });
  } catch (e) { return Response.json({ error: e instanceof Error ? e.message : "Invalid request" }, { status: e instanceof Error && e.message === "Request body is too large" ? 413 : 400 }); }
}
export async function loader() { return Response.json({ error: "Method not allowed" }, { status: 405, headers: { allow: "POST" } }); }
