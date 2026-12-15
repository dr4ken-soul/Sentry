import type { Route } from "./+types/api.checks";
import { parseIntent, readJsonBody } from "~/lib/validation";
import { evaluate, resolveApprovedPairRegistry, createPendingRun } from "~/lib/evaluator";
import { resolveCentaurEvidence } from "~/lib/centaur";
import { resolveCentaurAccess } from "~/lib/centaur-access";
import { repository } from "~/lib/persistence";
import { ownerIdFromSession } from "~/lib/session.server";

export async function action({ request }: Route.ActionArgs) {
  const owner = await ownerIdFromSession(request);
  if (!owner) return Response.json({ error: "Authentication required" }, { status: 401 });
  try {
    const body = await readJsonBody(request) as { intent?: unknown; policyId?: string };
    const intent = parseIntent(body.intent);
    const policies = await repository.listPolicies(owner);
    const stored = policies.find(p => p.id === body.policyId || p.policy.id === body.policyId);
    if (!stored) return Response.json({ error: "An owned policy is required" }, { status: 400 });

    const liveAccess = resolveCentaurAccess(process.env);
    if (!liveAccess.allowed) {
      return Response.json({
        error: "Live Centaur access is unavailable",
        liveAvailable: false,
        sourceStatus: "unavailable",
        reason: `Live Centaur access is unavailable until the operator confirms credentials, enablement, account access, licence and terms. Missing: ${liveAccess.missing.join(", ")}.`,
      }, { status: 503, headers: { "cache-control": "no-store" } });
    }
    const pairRegistry = resolveApprovedPairRegistry();
    if (!pairRegistry) {
      return Response.json({
        error: "Approved pair registry is unavailable",
        liveAvailable: true,
        sourceStatus: "unavailable",
        reason: "The maintained Sentry-approved pair registry is unavailable, so a live assessment cannot be evaluated.",
      }, { status: 503, headers: { "cache-control": "no-store" } });
    }

    const evidence = await resolveCentaurEvidence({
      apiKey: process.env.CENTAUR_API_KEY!,
      liveEnabled: true,
      assetRef: intent.Symbol.split("/")[0],
    });
    const result = evaluate(intent, stored.policy, evidence, new Date().toISOString(), pairRegistry);
    const pendingRun = createPendingRun(result, { intent, policyVersion: stored.policy.version, fallbackApplied: result.freshness.fallbackApplied }, owner);
    return Response.json({ ...result, pendingRunId: pendingRun.id, policyVersion: stored.policy.version, fallbackApplied: result.freshness.fallbackApplied, sourceStatus: evidence.state }, { status: 201, headers: { "cache-control": "no-store" } });
  } catch (e) { return Response.json({ error: e instanceof Error ? e.message : "Invalid request" }, { status: 400 }); }
}

export async function loader() {
  return Response.json({ error: "Method not allowed" }, { status: 405, headers: { allow: "POST" } });
}
