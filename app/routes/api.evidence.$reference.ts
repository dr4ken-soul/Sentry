import type { Route } from "./+types/api.evidence.$reference";
import { ownerIdFromSession } from "~/lib/session.server";
import { resolveCentaurEvidence } from "~/lib/centaur";

export async function loader({request,params}:Route.LoaderArgs){
  const owner=await ownerIdFromSession(request); if(!owner)return Response.json({error:"Authentication required"},{status:401});
  if(!params.reference || params.reference.length>200)return Response.json({error:"Invalid reference"},{status:400});
  const evidence=await resolveCentaurEvidence({apiKey:process.env.CENTAUR_API_KEY??"",liveEnabled:process.env.CENTAUR_LIVE_ENABLED==="true"});
  const reference=evidence.references?.find(item=>item.sourceId===params.reference);
  if(!reference)return Response.json({error:"Evidence unavailable",state:evidence.state},{status:evidence.state==="denied"?403:503});
  return Response.json({reference,state:evidence.state},{headers:{"cache-control":"no-store"}});
}
