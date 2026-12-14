import type { Route } from "./+types/api.checks.live";
import { parseIntent } from "~/lib/validation";
import { evaluate } from "~/lib/evaluator";
import { samplePolicy } from "~/lib/policy";
import { resolveCentaurEvidence } from "~/lib/centaur";

export async function action({ request }: Route.ActionArgs) {
  try {
    const intent = parseIntent((await request.json() as { intent?: unknown }).intent);
    const evidence = await resolveCentaurEvidence({apiKey:process.env.CENTAUR_API_KEY??"",liveEnabled:process.env.CENTAUR_LIVE_ENABLED==="true",assetRef: intent.Symbol.split("/")[0]});
    const result = evaluate(intent, samplePolicy, evidence, new Date().toISOString());
    const unavailable = evidence.state !== "present" && evidence.state !== "partial";
    const status = unavailable ? 503 : 200;
    return Response.json({ ...result, mode: "live", sourceStatus: evidence.state, reason: unavailable ? "Centaur evidence is not currently available." : undefined }, { status, headers: { "cache-control": "no-store" } });
  } catch (e) { return Response.json({ error: e instanceof Error ? e.message : "Invalid request" }, { status: 400 }); }
}

export async function loader() {
  return Response.json({ error: "Method not allowed" }, { status: 405, headers: { allow: "POST" } });
}
