export type LiveState = "present" | "missing" | "unavailable" | "denied" | "rate_limited" | "partial" | "incomplete";

/**
 * Human-readable wording for each truthful Centaur live state.
 *
 * The Sources page shows the real provider state rather than static copy, so
 * an operator can see at a glance whether the integration is live, blocked by
 * permission, throttled, or simply has nothing for the requested asset.
 */
export function centaurStatusLabel(state: LiveState): string {
  switch (state) {
    case "present": return "Live evidence is available";
    case "missing": return "No live evidence for this asset yet";
    case "unavailable": return "Live evidence is unavailable";
    case "denied": return "Live evidence access was denied — the key or account lacks permission";
    case "rate_limited": return "Live evidence request was rate limited — the hourly request allowance is exhausted";
    case "partial": return "Live evidence is partial — pagination was capped before the feed was fully read";
    case "incomplete": return "Live evidence is incomplete — some trade events could not be attributed to a source";
  }
}
