import type { Route } from "./+types/api.pair-candidates";
import { z } from "zod";
import { ownerIdFromSession } from "~/lib/session.server";
import { repository } from "~/lib/persistence";
import {
  CoinGeckoClient,
  CoinGeckoAuthError,
  CoinGeckoPlanError,
  CoinGeckoRateLimitError,
  CoinGeckoTransientError,
  type CoinGeckoTicker,
} from "~/lib/coingecko-client";
import { importPairCandidates, parseApprovedExchanges, selectApprovedExchanges } from "~/lib/pair-importer";

/**
 * CoinGecko importer gate.
 *
 * Commercial use requires a paid plan and visible CoinGecko attribution, so the
 * importer stays off until the operator records acceptance of CoinGecko's
 * commercial terms. It also only reads the exchanges the operator has
 * explicitly approved; an empty allowlist means no provider call is made.
 */
const bodySchema = z.object({
  action: z.enum(["import", "approve", "reject"]),
  symbol: z.string().min(1).optional(),
  exchangeId: z.string().min(1).optional(),
}).strict();

const env = (): Record<string, string | undefined> => (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};

function enabled(): boolean {
  return env().COINGECKO_IMPORTER_ENABLED === "true" && Boolean(env().COINGECKO_API_KEY);
}

function termsAccepted(): boolean {
  return env().COINGECKO_TERMS_ACCEPTED === "true";
}

function approvedExchanges(): string[] {
  return parseApprovedExchanges(env().COINGECKO_APPROVED_EXCHANGES);
}

function stateFor(error: unknown): "quota_exhausted" | "plan_required" | "unavailable" {
  if (error instanceof CoinGeckoRateLimitError) return "quota_exhausted";
  if (error instanceof CoinGeckoPlanError || error instanceof CoinGeckoAuthError) return "plan_required";
  if (error instanceof CoinGeckoTransientError) return "unavailable";
  return "unavailable";
}

export async function loader({ request }: Route.LoaderArgs): Promise<Response> {
  const owner = await ownerIdFromSession(request);
  if (!owner) return Response.json({ error: "Authentication required" }, { status: 401 });
  if (!enabled()) return Response.json({ candidates: [], state: "disabled" });
  const candidates = await repository.listPairCandidates(owner, "pending");
  return Response.json({
    candidates,
    state: candidates.length ? "pending" : "ready",
    approvedExchanges: approvedExchanges(),
  });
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
    if (!termsAccepted()) {
      return Response.json({ error: "CoinGecko commercial terms must be accepted before importing" }, { status: 409 });
    }
    const allowlist = approvedExchanges();
    if (!allowlist.length) {
      return Response.json({
        error: "No approved exchanges are configured. Set COINGECKO_APPROVED_EXCHANGES before importing.",
        state: "unavailable",
      }, { status: 409 });
    }
    try {
      const client = new CoinGeckoClient({ apiKey: env().COINGECKO_API_KEY ?? "", pro: env().COINGECKO_PRO === "true" });
      const providerExchanges = (await client.listExchangeIds()) as Array<{ id?: string }>;
      const exchanges = selectApprovedExchanges(allowlist, providerExchanges);
      if (!exchanges.length) {
        return Response.json({ error: "None of the approved exchanges exist in the CoinGecko exchange list", state: "unavailable" }, { status: 502 });
      }
      const outcome = await importPairCandidates({
        approvedExchanges: exchanges,
        fetchExchangeTickers: async (exchangeId, options) => {
          const page = await client.listExchangeTickers(exchangeId, { page: options.page, maxPages: 1 });
          return (page.tickers ?? []) as CoinGeckoTicker[];
        },
        store: {
          upsert: async candidate => { await repository.upsertPairCandidate(owner, candidate); },
        },
      });
      // Candidates expire inside the approved 24-hour window.
      await repository.prunePairCandidates(owner, 24 * 60 * 60 * 1000);
      const candidates = await repository.listPairCandidates(owner, "pending");
      return Response.json({
        candidates,
        state: "pending",
        import: { exchanges: outcome.exchanges, pagesRead: outcome.pagesRead, stored: outcome.stored, truncated: outcome.truncated },
      }, { status: 201 });
    } catch (error) {
      return Response.json({ error: "CoinGecko provider unavailable", state: stateFor(error) }, { status: error instanceof CoinGeckoRateLimitError ? 429 : 502 });
    }
  }

  if (!symbol || !exchangeId) return Response.json({ error: "symbol and exchangeId are required" }, { status: 400 });
  const reviewed = await repository.reviewPairCandidate(owner, symbol, exchangeId, operation === "approve" ? "approved" : "rejected");
  if (!reviewed) return Response.json({ error: "Candidate not found" }, { status: 404 });
  return Response.json({ symbol, exchangeId, status: operation === "approve" ? "approved" : "rejected" });
}
