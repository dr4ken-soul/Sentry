export interface TickerCandidateInput {
  base: string;
  target: string;
  market: { identifier: string; type?: string };
  last_traded_at?: number | string | null;
  is_stale?: boolean;
  is_anomaly?: boolean;
  volume?: unknown;
}

export interface NormalizedTickerCandidate {
  symbol: string;
  exchangeId: string;
  observedAt?: string;
}

/** Normalizes only CEX spot identity; provider market metrics are intentionally discarded. */
export function normalizeTickerCandidate(input: TickerCandidateInput): NormalizedTickerCandidate | null {
  if (input.is_stale || input.is_anomaly) return null;
  if (input.market.type !== "spot" || !input.market.identifier) return null;
  const base = input.base.trim().toUpperCase();
  const target = input.target.trim().toUpperCase();
  if (!base || !target || !/^[A-Z0-9]+$/.test(base) || !/^[A-Z0-9]+$/.test(target)) return null;
  const observedAt = input.last_traded_at == null ? undefined : new Date(input.last_traded_at).toISOString();
  return { symbol: `${base}/${target}`, exchangeId: input.market.identifier, ...(observedAt ? { observedAt } : {}) };
}
