import type { Route } from "./+types/api.policies.$id";
import { repository } from "~/lib/persistence";
import { ownerIdFromSession } from "~/lib/session.server";
import { parsePolicy } from "~/lib/policy";
import { requireSameOrigin } from "~/lib/security-guards";
export async function action({request,params}:Route.ActionArgs){
  const origin=requireSameOrigin(request); if(origin)return origin;
  const owner=await ownerIdFromSession(request); if(!owner)return Response.json({error:"Authentication required"},{status:401});
  if(request.method==="PUT"){ try { const body=await request.json() as {policy?:unknown}; const policy=parsePolicy(body.policy); const updated=await repository.updatePolicy(owner,params.id,policy); return updated?Response.json(updated):Response.json({error:"Not found"},{status:404}); } catch(e){ return Response.json({error:e instanceof Error?e.message:"Invalid policy"},{status:400}); } }
  if(request.method==="DELETE"){ const ok=await repository.deletePolicy(owner,params.id); return ok?Response.json({deleted:true}):Response.json({error:"Not found"},{status:404}); }
  return Response.json({error:"Method not allowed"},{status:405});
}
