import type { Route } from "./+types/api.checks.live";
import { parseIntent } from "~/lib/validation";
import { evaluate } from "~/lib/evaluator";
import { samplePolicy } from "~/lib/policy";

export async function action({ request }: Route.ActionArgs) {
  try {
    const intent = parseIntent((await request.json() as { intent?: unknown }).intent);
    const result = evaluate(intent, samplePolicy, { state: "unavailable" }, new Date().toISOString());
    return Response.json({ ...result, mode: "live", sourceStatus: "unavailable", reason: "Centaur partner access and data-display permission are not confirmed." }, { status: 503, headers: { "cache-control": "no-store" } });
  } catch (e) { return Response.json({ error: e instanceof Error ? e.message : "Invalid request" }, { status: 400 }); }
}
