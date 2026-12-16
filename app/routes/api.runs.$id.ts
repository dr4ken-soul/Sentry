import type { Route } from "./+types/api.runs.$id";
import { repository } from "~/lib/persistence";
import { ownerIdFromSession } from "~/lib/session.server";
import { requireSameOrigin } from "~/lib/security-guards";
export async function action({request,params}:Route.ActionArgs){
  const origin=requireSameOrigin(request);if(origin)return origin;
  if(request.method!=="DELETE")return Response.json({error:"Method not allowed"},{status:405});
  const owner=await ownerIdFromSession(request);if(!owner)return Response.json({error:"Authentication required"},{status:401});
  const ok=await repository.deleteRun(owner,params.id);return ok?Response.json({deleted:true}):Response.json({error:"Not found"},{status:404});
}
