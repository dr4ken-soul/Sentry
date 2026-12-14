import type { Route } from "./+types/api.runs";
import { repository } from "~/lib/persistence";
import { ownerIdFromSession } from "~/lib/session.server";
export async function loader({request}:Route.LoaderArgs){ const owner=await ownerIdFromSession(request); if(!owner)return Response.json({error:"Authentication required"},{status:401}); const runs=await repository.listRuns(owner); return Response.json({runs}); }
export async function action({request:_request}:Route.LoaderArgs){ return Response.json({error:"Use POST /api/checks; callers cannot author run results"},{status:405,headers:{allow:"GET"}}); }
