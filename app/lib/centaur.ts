/**
 * Centaur evidence adapter.
 *
 * Contract verified against the official Centaur Partner documentation on
 * 2026-12-14; see `.research/centaur-contract.md` for the full reference.
 *
 * There is no documented `/v1/evidence` endpoint. The real evidence surface is:
 *   - `GET /v2/events`   trade events (open/close/increase/decrease)
 *   - `GET /v2/messages` source messages that carry the original post + attribution
 *   - `GET /v2/positions/open` current open positions
 *
 * A trade event links to its source post through `messageId` (the opaque
 * Source Message ID). Sentry never stores raw source text; it keeps only the
 * reference, attribution and the original-post timestamp.
 */
import { CentaurClient, CentaurError, type CentaurEvent, type CentaurMessage, type CentaurPosition } from "./centaur-client";

/**
 * Default cursor-page budget for one evidence read.
 *
 * 25 pages x 200 rows is 5000 events per read, using 25 of the documented
 * 1000 hourly requests. Raise it only with the hourly allowance in mind.
 */
export const DEFAULT_MAX_PAGES = 25;

/**
 * Maximum source-message ids requested in one call.
 *
 * Each id is an opaque Source Message ID, so a batch of 100 keeps the request
 * line comfortably short while limiting the number of provider calls.
 */
export const MESSAGE_ID_BATCH_SIZE = 100;

function chunk<T>(items: T[], size: number): T[][] {
  const batches: T[][] = [];
  for (let index = 0; index < items.length; index += size) batches.push(items.slice(index, index + size));
  return batches;
}

export type CentaurEvidence = {
  state: "present" | "missing" | "unavailable" | "denied" | "partial" | "rate_limited" | "incomplete";
  observedAt?: string;
  /** Backward-compatible evidence references consumed by existing API/UI code. */
  references?: Array<{ sourceType: string; sourceId?: string; url?: string; attribution?: string; sourceAt?: string }>;
  /** Provider-native identities, kept separate from the legacy source reference shape. */
  typedReferences?: Array<{
    kind: "event" | "message" | "position" | "trade_view";
    id: string;
    timestamp?: string;
    timestampSemantics: "event_time" | "source_post_time" | "position_open_time" | "none";
  }>;
};

export interface CentaurAdapterOptions {
  apiKey: string;
  liveEnabled: boolean;
  fetchImpl?: typeof fetch;
  /** Optional asset reference (for example `BTC`) used to scope the evidence read. */
  assetRef?: string;
  /**
   * Maximum cursor pages read per endpoint.
   *
   * Centaur allows 1000 requests per API key per rolling hour. Each cursor
   * page is one request, so the default of 25 pages stays well inside that
   * allowance while reading far more of the feed than the original cap of 5.
   */
  maxPages?: number;
}

/** Strips markup and script content before any source text is displayed. */
export function sanitizeCentaurText(input: string): string {
  return input
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<iframe\b[^>]*>[\s\S]*?<\/iframe>/gi, "")
    .replace(/on\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "")
    .trim();
}

function attributionFor(message: CentaurMessage): string | undefined {
  const identity = message.source?.identity;
  const name = identity?.displayName ?? identity?.handle;
  const platform = message.source?.platform ?? identity?.platform;
  const parts = [name, platform].filter((part): part is string => Boolean(part));
  return parts.length ? parts.join(" \u00b7 ") : undefined;
}

function stateForError(error: unknown): CentaurEvidence["state"] {
  if (error instanceof CentaurError) return error.state === "invalid_request" ? "unavailable" : error.state;
  return "unavailable";
}

/**
 * Reads permitted Centaur evidence for the requested asset.
 *
 * States are truthful and never silently substituted:
 *   present     evidence with source attribution was found
 *   missing     the provider answered but has no evidence for the request
 *   partial     pagination was capped, so the read is incomplete
 *   incomplete  some events could not be attributed to a source message
 *   denied      the key is missing a scope or the account is ineligible
 *   rate_limited the request allowance was exhausted
 *   unavailable the provider could not be reached or the config is absent
 */
export async function resolveCentaurEvidence(options: CentaurAdapterOptions): Promise<CentaurEvidence> {
  if (!options.liveEnabled || !options.apiKey) return { state: "unavailable" };

  const maxPages = options.maxPages ?? DEFAULT_MAX_PAGES;
  const client = new CentaurClient({
    apiKey: options.apiKey,
    fetchImpl: options.fetchImpl,
    maxPages,
  });

  const assetRefs = options.assetRef ? [options.assetRef] : undefined;
  let events: CentaurEvent[] = [];
  let positions: CentaurPosition[] = [];
  let feedGroups: Awaited<ReturnType<CentaurClient["listAllFeed"]>>["items"] = [];
  let truncated = false;
  try {
    const [eventPage, positionPage, feedPage] = await Promise.all([
      client.listAllEvents(
        { assetRefs, types: ["open", "close", "increase", "decrease"], limit: 200 },
        { maxPages },
      ),
      client.listAllOpenPositions({ assetRefs }, { maxPages: 1 }),
      client.listAllFeed({ assetRefs, kinds: "trade,view", limit: 100 }, { maxPages: 1 }),
    ]);
    events = eventPage.items;
    positions = positionPage.items;
    feedGroups = feedPage.items;
    truncated = eventPage.truncated || positionPage.truncated || feedPage.truncated;
  } catch (error) {
    return { state: stateForError(error) };
  }
  // A read that stopped early still produced usable evidence; report it as
  // partial rather than throwing away what was already collected.

  if (!events.length && !positions.length && !feedGroups.length) {
    return { state: "missing" };
  }

  const messageIds = [...new Set(events.map(event => event.messageId).filter((id): id is string => Boolean(id)))];
  const messages: CentaurMessage[] = [];
  if (messageIds.length) {
    // Source-message ids are requested in batches. A large feed produces
    // thousands of ids, and a single comma-separated query would exceed the
    // request-line limit and fail the whole hydration.
    for (const batch of chunk(messageIds, MESSAGE_ID_BATCH_SIZE)) {
      try {
        const messagePage = await client.listAllMessages({ ids: batch, limit: 200 }, { maxPages: 1 });
        messages.push(...messagePage.items);
        if (messagePage.truncated) truncated = true;
      } catch (error) {
        const failure = stateForError(error);
        // A message read that fails after the events were read leaves evidence
        // that cannot be attributed, which is an incomplete read, not a dead one.
        if (failure === "unavailable" && events.length) return { state: "incomplete", observedAt: events[0]?.timeOfEvent, references: [] };
        return { state: failure };
      }
    }
  }

  const byId = new Map(messages.map(message => [String(message.id), message]));
  const references: NonNullable<CentaurEvidence["references"]> = [];
  const typedReferences: NonNullable<CentaurEvidence["typedReferences"]> = [];
  let unattributed = 0;
  let newestEventAt: string | undefined;
  let newestSourceAt: string | undefined;

  for (const event of events) {
    typedReferences.push({
      kind: "event",
      id: String(event.id),
      timestamp: event.timeOfEvent,
      timestampSemantics: "event_time",
    });
    if (event.positionId != null) {
      typedReferences.push({
        kind: "position",
        id: String(event.positionId),
        timestampSemantics: "position_open_time",
      });
    }
    const eventTime = event.timeOfEvent;
    if (eventTime && (!newestEventAt || eventTime > newestEventAt)) newestEventAt = eventTime;
    if (!event.messageId) { unattributed += 1; continue; }
    const message = byId.get(String(event.messageId));
    if (!message) { unattributed += 1; continue; }
    const sourceAt = message.source?.preview?.writtenAt;
    if (sourceAt && (!newestSourceAt || sourceAt > newestSourceAt)) newestSourceAt = sourceAt;
    typedReferences.push({
      kind: "message",
      id: String(message.id),
      timestamp: sourceAt,
      timestampSemantics: "source_post_time",
    });
    references.push({
      sourceType: "Centaur",
      sourceId: String(message.id),
      url: message.source?.preview?.url ?? undefined,
      attribution: attributionFor(message),
      sourceAt,
    });
  }

  for (const position of positions) {
    typedReferences.push({
      kind: "position",
      id: String(position.id),
      timestamp: position.openAt,
      timestampSemantics: "position_open_time",
    });
  }
  for (const group of feedGroups) {
    for (const view of group.views ?? []) {
      typedReferences.push({
        kind: "trade_view",
        id: String(view.id),
        timestampSemantics: "none",
      });
    }
  }

  // Freshness is anchored to the source post time when attribution exists,
  // because that is the moment the evidence actually became public.
  const observedAt = newestSourceAt ?? newestEventAt;
  if (truncated) return { state: "partial", observedAt, references, typedReferences };
  if (unattributed > 0) return { state: "incomplete", observedAt, references, typedReferences };
  return { state: references.length || typedReferences.length ? "present" : "missing", observedAt, references, typedReferences };
}

/** Convenience helper for callers that need the raw position view. */
export async function resolveCentaurPositions(options: CentaurAdapterOptions): Promise<{ state: CentaurEvidence["state"]; positions: CentaurPosition[] }> {
  if (!options.liveEnabled || !options.apiKey) return { state: "unavailable", positions: [] };
  const client = new CentaurClient({ apiKey: options.apiKey, fetchImpl: options.fetchImpl, maxPages: options.maxPages ?? DEFAULT_MAX_PAGES });
  try {
    const page = await client.listAllOpenPositions(
      { assetRefs: options.assetRef ? [options.assetRef] : undefined },
      { maxPages: options.maxPages ?? DEFAULT_MAX_PAGES },
    );
    return { state: page.items.length ? "present" : "missing", positions: page.items };
  } catch (error) {
    return { state: stateForError(error), positions: [] };
  }
}