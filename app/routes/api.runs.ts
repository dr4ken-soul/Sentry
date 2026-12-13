import type { Route } from "./+types/api.runs";
import { repository } from "~/lib/persistence";
import { ownerIdFromSession } from "~/lib/session.server";
export async function loader({request}:Route.LoaderArgs){ const owner=await ownerIdFromSession(request); if(!owner)return Response.json({error:"Authentication required"},{status:401}); const runs=await repository.listRuns(owner); return Response.json({runs}); }
export async function action({request}:Route.LoaderArgs){ if(request.method!=="POST")return Response.json({error:"Method not allowed"},{status:405}); const owner=await ownerIdFromSession(request); if(!owner)return Response.json({error:"Authentication required"},{status:401}); const body=await request.json() as {result?:unknown}; if(!body.result)return Response.json({error:"Result required"},{status:400}); const run=await repository.createRun(owner,body.result as never); return Response.json(run,{status:201}); }
