import { projectTickersToCandidates, type PairCandidate } from "./pair-registry";
import type { TickerCandidateInput } from "./coingecko";

/**
 * Pair-candidate import run.
 *
 * The importer never scans every exchange on the provider. CoinGecko publishes
 * hundreds of exchanges, and Sentry only wants candidates from venues its
 * operator has approved, so the allowlist is explicit and empty means no
 * import runs at all.
 */
export const DEFAULT_MAX_PAGES = 50;
export const COINGECKO_PAGE_SIZE = 100;

export function parseApprovedExchanges(value: string | undefined | null): string[] {
  if (!value) return [];
  return value.split(",").map(part => part.trim().toLowerCase()).filter(Boolean);
}

/** Keeps only allowlisted exchanges that actually exist in the provider list. */
export function selectApprovedExchanges(approved: string[], providerExchanges: Array<{ id?: string }>): string[] {
  if (!approved.length) return [];
  const available = new Set(providerExchanges.map(exchange => String(exchange.id ?? "").toLowerCase()).filter(Boolean));
  return approved.filter(id => available.has(id));
}

export interface ImporterStore {
  upsert(candidate: PairCandidate): Promise<void>;
}

export interface ImportPairCandidatesOptions {
  approvedExchanges: string[];
  fetchExchangeTickers: (exchangeId: string, options: { page: number }) => Promise<TickerCandidateInput[]>;
  store: ImporterStore;
  maxPages?: number;
  now?: Date;
}

export interface ImportPairCandidatesResult {
  exchanges: string[];
  pagesRead: number;
  stored: number;
  truncated: boolean;
}

/**
 * Reads every documented page of each approved exchange and stores the
 * projected candidates. Provider price, volume, logo and raw payload fields are
 * discarded by the projection before anything is stored.
 */
export async function importPairCandidates(options: ImportPairCandidatesOptions): Promise<ImportPairCandidatesResult> {
  const maxPages = Math.max(1, Math.min(options.maxPages ?? DEFAULT_MAX_PAGES, DEFAULT_MAX_PAGES));
  const now = options.now ?? new Date();
  let pagesRead = 0;
  let stored = 0;
  let truncated = false;

  for (const exchangeId of options.approvedExchanges) {
    for (let page = 1; page <= maxPages; page += 1) {
      const tickers = await options.fetchExchangeTickers(exchangeId, { page });
      pagesRead += 1;
      const candidates = projectTickersToCandidates(tickers, now);
      for (const candidate of candidates) {
        await options.store.upsert(candidate);
        stored += 1;
      }
      if (tickers.length < COINGECKO_PAGE_SIZE) break;
      if (page === maxPages) truncated = true;
    }
  }

  return { exchanges: options.approvedExchanges, pagesRead, stored, truncated };
}
