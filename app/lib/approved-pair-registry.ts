import type { EvaluationContext } from "./evaluator";

/**
 * The maintained Sentry-approved pair registry.
 *
 * This is the curated set of pairs Sentry is willing to assess. It is
 * deliberately separate from the synthetic `SAMPLE DATA` fixture in
 * `app/lib/policy.ts`: the sample path uses a static fixture with no external
 * requests, while a live assessment uses this reviewed registry and reports
 * it as the approved registry rather than the sample fixture.
 *
 * The operator edits `pairs` here and can override the provenance metadata
 * (version and review timestamp) through `SENTRY_PAIR_REGISTRY_VERSION` and
 * `SENTRY_PAIR_REGISTRY_REVIEWED_AT`.
 */
export const APPROVED_PAIR_REGISTRY = {
  version: "approved-v1",
  reviewedAt: "2026-12-15",
  pairs: ["BTC/USD", "ETH/USD"],
} as const;

function normalize(symbol: string): string {
  return symbol.trim().toUpperCase();
}

/** True when the pair is in the maintained approved registry. */
export function isApprovedPair(symbol: string): boolean {
  const normalized = normalize(symbol);
  return APPROVED_PAIR_REGISTRY.pairs.some(pair => normalize(pair) === normalized);
}

/**
 * The registry provenance reported with a live assessment.
 *
 * `source` is always "Sentry approved registry"; the sample fixture is never
 * reported for a live result.
 */
export function resolveApprovedPairRegistry(env: NodeJS.ProcessEnv = process.env): EvaluationContext | undefined {
  const version = env.SENTRY_PAIR_REGISTRY_VERSION?.trim() || APPROVED_PAIR_REGISTRY.version;
  const reviewedAt = env.SENTRY_PAIR_REGISTRY_REVIEWED_AT?.trim() || APPROVED_PAIR_REGISTRY.reviewedAt;
  const reviewStatus = env.SENTRY_PAIR_REGISTRY_REVIEW_STATUS?.trim().toLowerCase();
  // An explicit status may only be "approved"; an unset status means the
  // shipped registry, which is approved.
  if (reviewStatus && reviewStatus !== "approved") return undefined;
  if (!Number.isFinite(Date.parse(reviewedAt))) return undefined;
  return { version, source: "Sentry approved registry", reviewedAt };
}
