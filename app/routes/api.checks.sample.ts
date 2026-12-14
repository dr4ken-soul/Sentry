import type { Route } from "./+types/api.checks.sample"; import { parseIntent } from "~/lib/validation"; import { evaluate } from "~/lib/evaluator"; import { samplePolicy } from "~/lib/policy"; import { sampleEvidence } from "~/lib/sample";
export async function action({request}:Route.ActionArgs){try{const body=await request.json() as {intent?:unknown};const intent=parseIntent(body.intent);const result=evaluate(intent,samplePolicy,sampleEvidence,new Date().toISOString());return Response.json({...result,mode:"sample"},{headers:{"cache-control":"no-store"}});}catch(e){return Response.json({error:e instanceof Error?e.message:"Invalid request"},{status:400});}}

export async function loader() {
  return Response.json({ error: "Method not allowed" }, { status: 405, headers: { allow: "POST" } });
}
