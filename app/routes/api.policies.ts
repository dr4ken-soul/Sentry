import type { Route } from "./+types/api.policies";
import { repository } from "~/lib/persistence";
import { ownerIdFromSession } from "~/lib/session.server";
export async function loader({request}:Route.LoaderArgs){ const owner=await ownerIdFromSession(request); if(!owner)return Response.json({error:"Authentication required"},{status:401}); return Response.json({policies:await repository.listPolicies(owner)}); }
export async function action({request}:Route.LoaderArgs){ if(request.method!=="POST")return Response.json({error:"Method not allowed"},{status:405}); const owner=await ownerIdFromSession(request); if(!owner)return Response.json({error:"Authentication required"},{status:401}); const body=await request.json() as {policy?:unknown}; if(!body.policy)return Response.json({error:"Policy required"},{status:400}); return Response.json(await repository.createPolicy(owner,body.policy as never),{status:201}); }
