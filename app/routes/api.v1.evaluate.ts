import type { Route } from "./+types/api.v1.evaluate";
import { parseIntent } from "~/lib/validation";
import { evaluate } from "~/lib/evaluator";
import { sampleEvidence } from "~/lib/sample";
import { repository } from "~/lib/persistence";
import { hashCredential } from "~/lib/credentials";

export async function action({ request }: Route.ActionArgs) {
  const auth = request.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return Response.json({ error: "Authentication required" }, { status: 401 });
  const raw = auth.slice("Bearer ".length).trim();
  const pepper = process.env.AGENT_CREDENTIAL_PEPPER;
  if (!raw || !pepper) return Response.json({ error: "Authentication required" }, { status: 401 });
  const owner = await repository.findOwnerByCredential(raw, pepper);
  if (!owner) return Response.json({ error: "Invalid or revoked credential" }, { status: 401 });
  try {
    const body = await request.json() as { intent?: unknown; policyId?: string; mode?: string };
    const intent = parseIntent(body.intent);
    if (body.mode !== "agent") return Response.json({ error: "Agent requests require mode=agent" }, { status: 400 });
    const policies = await repository.listPolicies(owner.ownerId);
    const policy = policies.find(p => p.id === body.policyId || p.policy.id === body.policyId);
    if (!policy) return Response.json({ error: "A policy owned by this credential is required" }, { status: 403 });
    const result = evaluate(intent, policy.policy, sampleEvidence, new Date().toISOString());
    return Response.json({ ...result, mode: "agent", ownerId: owner.ownerId }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Invalid request" }, { status: 400 });
  }
}
