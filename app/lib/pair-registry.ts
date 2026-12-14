import { normalizeTickerCandidate, type TickerCandidateInput } from "./coingecko";

export type PairCandidateStatus = "pending" | "approved" | "rejected";
export interface PairCandidate {
  symbol: string;
  exchangeId: string;
  observedAt?: string;
  fetchedAt: string;
  status: PairCandidateStatus;
  source: "coingecko";
}

export function projectTickersToCandidates(tickers: TickerCandidateInput[], now = new Date()): PairCandidate[] {
  return tickers.flatMap((ticker) => {
    const normalized = normalizeTickerCandidate(ticker);
    return normalized ? [{ ...normalized, fetchedAt: now.toISOString(), status: "pending" as const, source: "coingecko" as const }] : [];
  });
}

export function isExpired(candidate: PairCandidate, nowMs: number, ttlMs = 24 * 60 * 60 * 1000): boolean {
  return nowMs - Date.parse(candidate.fetchedAt) >= ttlMs;
}

export interface PairRegistryStore {
  listPending(): Promise<PairCandidate[]>;
  approve(symbol: string, exchangeId: string): Promise<void>;
  reject(symbol: string, exchangeId: string): Promise<void>;
  listApproved(): Promise<PairCandidate[]>;
  upsertPending(candidate: PairCandidate): Promise<void>;
}

export class InMemoryPairRegistryStore implements PairRegistryStore {
  private readonly candidates = new Map<string, PairCandidate>();
  private key(symbol: string, exchangeId: string): string { return `${symbol}:${exchangeId}`; }
  async upsertPending(candidate: PairCandidate): Promise<void> { this.candidates.set(this.key(candidate.symbol, candidate.exchangeId), { ...candidate, status: "pending" }); }
  async listPending(): Promise<PairCandidate[]> { return Array.from(this.candidates.values()).filter((candidate) => candidate.status === "pending"); }
  async approve(symbol: string, exchangeId: string): Promise<void> { const candidate = this.candidates.get(this.key(symbol, exchangeId)); if (candidate) this.candidates.set(this.key(symbol, exchangeId), { ...candidate, status: "approved" }); }
  async reject(symbol: string, exchangeId: string): Promise<void> { const candidate = this.candidates.get(this.key(symbol, exchangeId)); if (candidate) this.candidates.set(this.key(symbol, exchangeId), { ...candidate, status: "rejected" }); }
  async listApproved(): Promise<PairCandidate[]> { return Array.from(this.candidates.values()).filter((candidate) => candidate.status === "approved"); }
}
