import type { Route } from "./+types/api.checks";
import { parseIntent, readJsonBody } from "~/lib/validation";
import { evaluate } from "~/lib/evaluator";
import { resolveCentaurEvidence } from "~/lib/centaur";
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
    const evidence = await resolveCentaurEvidence({apiKey:process.env.CENTAUR_API_KEY??"",liveEnabled:process.env.CENTAUR_LIVE_ENABLED==="true",assetRef: intent.Symbol.split("/")[0]});
    const result = evaluate(intent, stored.policy, evidence, new Date().toISOString());
    const run = await repository.createRun(owner, result, { intent, policyVersion: stored.policy.version, fallbackApplied: result.freshness.fallbackApplied });
    return Response.json({ ...result, runId: run.id, policyVersion: stored.policy.version, fallbackApplied: result.freshness.fallbackApplied, sourceStatus: evidence.state }, { status: 201, headers: { "cache-control": "no-store" } });
  } catch (e) { return Response.json({ error: e instanceof Error ? e.message : "Invalid request" }, { status: 400 }); }
}

export async function loader() {
  return Response.json({ error: "Method not allowed" }, { status: 405, headers: { allow: "POST" } });
}
