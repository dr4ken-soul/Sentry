import { createPendingRun, promotePendingRun } from "~/lib/evaluator";
import { ownerIdFromSession } from "~/lib/session.server";

const supportedProviders = new Set(["gemini"]);

/**
 * Independent explanation path. The deterministic assessment is never
 * re-evaluated here and no verdict is included in the response contract.
 *
 * The same module also exposes the pending-run promotion action when it is
 * registered at `/api/runs/:id/save`; the URL keeps that operation independent
 * from `/api/explain`.
 */
export async function action({ request, params }: { request: Request; params: { id?: string } }) {
  const pathname = new URL(request.url).pathname;
  if (pathname.endsWith("/save")) {
    const owner = await ownerIdFromSession(request);
    if (!owner) return Response.json({ error: "Authentication required" }, { status: 401 });
    const segments = pathname.split("/").filter(Boolean);
    const id = params.id ?? segments[segments.length - 2];
    if (!id) return Response.json({ error: "Pending run not found" }, { status: 404 });
    const run = await promotePendingRun(id, owner, request);
    if (!run) return Response.json({ error: "Pending run not found" }, { status: 404 });
    return Response.json(run, { status: 201, headers: { "cache-control": "no-store" } });
  }

  const provider = process.env.AI_PROVIDER?.trim().toLowerCase();
  const apiKey = process.env.AI_API_KEY?.trim();
  if (!provider || !apiKey) {
    return Response.json({ status: "not_requested" as const }, { headers: { "cache-control": "no-store" } });
  }

  let result: unknown;
  try {
    const body = await request.json() as { result?: unknown };
    result = body.result;
  } catch {
    return Response.json({ status: "unavailable" as const }, { headers: { "cache-control": "no-store" } });
  }
  if (result === undefined) {
    return Response.json({ status: "unavailable" as const }, { headers: { "cache-control": "no-store" } });
  }
  if (!supportedProviders.has(provider)) {
    return Response.json({ status: "unavailable" as const }, { headers: { "cache-control": "no-store" } });
  }

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `Explain this deterministic assessment using only its cited evidence. Do not introduce or change a verdict:\n${JSON.stringify(result)}` }] }],
        generationConfig: { temperature: 0 },
      }),
    });
    if (!response.ok) return Response.json({ status: "unavailable" as const }, { headers: { "cache-control": "no-store" } });
    const payload = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
    const text = payload.candidates?.[0]?.content?.parts?.map(part => part.text ?? "").join("").trim();
    if (!text) return Response.json({ status: "unavailable" as const }, { headers: { "cache-control": "no-store" } });
    return Response.json({ status: "available" as const, text }, { headers: { "cache-control": "no-store" } });
  } catch {
    return Response.json({ status: "unavailable" as const }, { headers: { "cache-control": "no-store" } });
  }
}

export async function loader() {
  return Response.json({ error: "Method not allowed" }, { status: 405, headers: { allow: "POST" } });
}

export { createPendingRun, promotePendingRun };
