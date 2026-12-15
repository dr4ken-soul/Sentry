import type { Route } from "./+types/api.checks.sample";
import { parseIntent } from "~/lib/validation";
import { evaluate } from "~/lib/evaluator";
import { samplePolicy } from "~/lib/policy";
import { sampleEvidence } from "~/lib/sample";
import { repository } from "~/lib/persistence";
import { ownerIdFromSession } from "~/lib/session.server";

/** Resolves the requested policy without permitting cross-owner access. */
async function resolvePolicy(request: Request, policyId: string) {
  if (policyId === samplePolicy.id) return samplePolicy;
  const owner = await ownerIdFromSession(request);
  if (!owner) return null;
  const stored = await repository.getPolicy(owner, policyId);
  return stored?.policy ?? null;
}

export async function action({ request }: Route.ActionArgs) {
  try {
    const body = await request.json() as { intent?: unknown; policyId?: string; save?: boolean };
    const intent = parseIntent(body.intent);
    if (!body.policyId) return Response.json({ error: "A policy selection is required" }, { status: 400 });
    const policy = await resolvePolicy(request, body.policyId);
    if (!policy) return Response.json({ error: "The selected policy is not available to this caller" }, { status: 403 });
    const result = evaluate(intent, policy, sampleEvidence, new Date().toISOString());
    if (body.save) {
      const owner = await ownerIdFromSession(request);
      if (!owner) return Response.json({ error: "Authentication required" }, { status: 401 });
      const run = await repository.createRun(owner, result, { intent, policyVersion: policy.version, fallbackApplied: result.freshness.fallbackApplied });
      return Response.json({ ...result, mode: "sample", policyId: policy.id, runId: run.id, saved: true }, { status: 201, headers: { "cache-control": "no-store" } });
    }
    return Response.json({ ...result, mode: "sample", policyId: policy.id }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Invalid request" }, { status: 400 });
  }
}

export async function loader() {
  return Response.json({ error: "Method not allowed" }, { status: 405, headers: { allow: "POST" } });
}
