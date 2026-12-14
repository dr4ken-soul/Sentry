import type { Route } from "./+types/api.pair-candidates";
import { z } from "zod";
import { ownerIdFromSession } from "~/lib/session.server";
import { CoinGeckoClient, CoinGeckoAuthError, CoinGeckoPlanError, CoinGeckoRateLimitError, CoinGeckoTransientError } from "~/lib/coingecko-client";
import { InMemoryPairRegistryStore, projectTickersToCandidates, type PairCandidate } from "~/lib/pair-registry";

/**
 * CoinGecko importer gate. Commercial use requires an operator to accept
 * CoinGecko's commercial terms (COINGECKO_TERMS_ACCEPTED=true) and use a paid plan.
 */
const bodySchema = z.object({ action: z.enum(["import", "approve", "reject"]), symbol: z.string().min(1).optional(), exchangeId: z.string().min(1).optional() }).strict();
const store = new InMemoryPairRegistryStore();
const env = (): Record<string, string | undefined> => (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};

function enabled(): boolean { return env().COINGECKO_IMPORTER_ENABLED === "true" && Boolean(env().COINGECKO_API_KEY); }
function termsAccepted(): boolean { return env().COINGECKO_TERMS_ACCEPTED === "true"; }
function stateFor(error: unknown): "quota_exhausted" | "plan_required" | "unavailable" | "pending" | "ready" {
  if (error instanceof CoinGeckoRateLimitError) return "quota_exhausted";
  if (error instanceof CoinGeckoPlanError || error instanceof CoinGeckoAuthError) return "plan_required";
  if (error instanceof CoinGeckoTransientError) return "unavailable";
  return "unavailable";
}

export async function loader({ request }: Route.LoaderArgs): Promise<Response> {
  const owner = await ownerIdFromSession(request);
  if (!owner) return Response.json({ error: "Authentication required" }, { status: 401 });
  if (!enabled()) return Response.json({ candidates: [], state: "disabled" });
  const candidates = await store.listPending();
  return Response.json({ candidates, state: candidates.length ? "pending" : "ready" });
}

export async function action({ request }: Route.LoaderArgs): Promise<Response> {
  const owner = await ownerIdFromSession(request);
  if (!owner) return Response.json({ error: "Authentication required" }, { status: 401 });
  if (!enabled()) return Response.json({ error: "CoinGecko importer is not enabled" }, { status: 409 });
  let body: unknown;
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON body" }, { status: 400 }); }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: "Invalid request body" }, { status: 400 });
  const { action: operation, symbol, exchangeId } = parsed.data;
  if (operation === "import") {
    if (!termsAccepted()) return Response.json({ error: "CoinGecko commercial terms must be accepted before importing" }, { status: 409 });
    try {
      const client = new CoinGeckoClient({ apiKey: env().COINGECKO_API_KEY ?? "", pro: false });
      const exchanges = await client.listExchangeIds() as Array<{ id?: string }>;
      const discovered: PairCandidate[] = [];
      for (const exchange of exchanges) {
        if (!exchange.id) continue;
        const result = await client.listExchangeTickers(exchange.id, { page: 1 });
        discovered.push(...projectTickersToCandidates(result.tickers));
      }
      for (const candidate of discovered) await store.upsertPending(candidate);
      return Response.json({ candidates: discovered, state: "pending" }, { status: 201 });
    } catch (error) {
      return Response.json({ error: "CoinGecko provider unavailable", state: stateFor(error) }, { status: error instanceof CoinGeckoRateLimitError ? 429 : 502 });
    }
  }
  if (!symbol || !exchangeId) return Response.json({ error: "symbol and exchangeId are required" }, { status: 400 });
  if (operation === "approve") await store.approve(symbol, exchangeId); else await store.reject(symbol, exchangeId);
  return Response.json({ candidates: await store.listPending(), state: "ready" });
}
