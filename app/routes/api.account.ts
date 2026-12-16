import type { Route } from "./+types/api.account";
import { repository } from "~/lib/persistence";
import { ownerIdFromSession } from "~/lib/session.server";
import { requireSameOrigin } from "~/lib/security-guards";
export async function action({request}:Route.ActionArgs){
  const origin=requireSameOrigin(request);if(origin)return origin;
  const owner=await ownerIdFromSession(request); if(!owner)return Response.json({error:"Authentication required"},{status:401});
  if(request.method!=="DELETE")return Response.json({error:"Method not allowed"},{status:405});
  await repository.deleteAccount(owner); return Response.json({deleted:true});
}
export async function loader() { return Response.json({ error: "Method not allowed" }, { status: 405, headers: { allow: "DELETE" } }); }
