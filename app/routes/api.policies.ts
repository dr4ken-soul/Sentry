import type { Route } from "./+types/api.policies";
import { repository } from "~/lib/persistence";
import { ownerIdFromSession } from "~/lib/session.server";
import { parsePolicy } from "~/lib/policy";
import { requireSameOrigin } from "~/lib/security-guards";
export async function loader({request}:Route.LoaderArgs){ const owner=await ownerIdFromSession(request); if(!owner)return Response.json({error:"Authentication required"},{status:401}); return Response.json({policies:await repository.listPolicies(owner)}); }
export async function action({request}:Route.LoaderArgs){ const origin=requireSameOrigin(request); if(origin)return origin; if(request.method!=="POST")return Response.json({error:"Method not allowed"},{status:405}); const owner=await ownerIdFromSession(request); if(!owner)return Response.json({error:"Authentication required"},{status:401}); try { const body=await request.json() as {policy?:unknown}; const policy=parsePolicy(body.policy); return Response.json(await repository.createPolicy(owner,policy),{status:201}); } catch(e) { return Response.json({error:e instanceof Error?e.message:"Invalid policy"},{status:400}); } }
