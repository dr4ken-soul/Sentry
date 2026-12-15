import { handleRequest } from "@vercel/react-router/entry.server";
import type { AppLoadContext, EntryContext } from "react-router";
import { ensureDatabaseSchema } from "./lib/schema-bootstrap.server";

export default async function (request: Request, responseStatusCode: number, responseHeaders: Headers, routerContext: EntryContext, loadContext?: AppLoadContext) {
  // The durable schema is applied once per cold start, before the first
  // request is served. It is idempotent and memoised, so it is not on the
  // request path.
  await ensureDatabaseSchema();
  return handleRequest(request, responseStatusCode, responseHeaders, routerContext, loadContext);
}
