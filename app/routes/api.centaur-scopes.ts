import type { Route } from "./+types/api.centaur-scopes";

/**
 * TEMPORARY diagnostic: reports which Centaur scopes the configured API key
 * can actually reach.
 *
 * The key is never returned or logged. This is a capability probe only: it
 * calls each documented read endpoint and reports the HTTP status, so the
 * operator can confirm the key's access without exposing the credential.
 */

const BASE = "https://api.centaur.io";

type Probe = { scope: string; endpoint: string };

async function call(apiKey: string, endpoint: string): Promise<{ status: number; ok: boolean; detail: string; body?: unknown }> {
  try {
    const response = await fetch(`${BASE}${endpoint}`, {
      headers: { "x-api-key": apiKey, accept: "application/json" },
      signal: AbortSignal.timeout(20000),
    });
    let detail = "";
    let body: unknown;
    try {
      body = await response.json();
      const parsed = body as { error?: { code?: string; message?: string } };
      if (parsed?.error?.code) detail = String(parsed.error.code);
      else if (parsed?.error?.message) detail = String(parsed.error.message).slice(0, 140);
    } catch {
      detail = response.statusText;
    }
    return { status: response.status, ok: response.ok, detail: response.ok ? "" : detail, body };
  } catch (error) {
    return { status: 0, ok: false, detail: error instanceof Error ? error.message.slice(0, 140) : "request failed" };
  }
}

/** Resolves a real trader id and asset id so the stats endpoints can be probed. */
async function resolveIds(apiKey: string): Promise<{ traderId?: string; assetId?: string; assetRef?: string }> {
  const ids: { traderId?: string; assetId?: string; assetRef?: string } = {};
  const traders = await call(apiKey, "/v2/traders?limit=1");
  if (traders.ok) {
    const rows = (traders.body as { data?: { results?: Array<{ id?: string; traderId?: string }> } })?.data?.results ?? [];
    const first = rows[0];
    if (first) ids.traderId = first.traderId ?? first.id;
  }
  const assets = await call(apiKey, "/v2/assets?search=BTC");
  if (assets.ok) {
    const rows = (assets.body as { data?: { results?: Array<{ id?: string; ref?: string; symbol?: string }> } })?.data?.results ?? [];
    const first = rows[0];
    if (first) {
      ids.assetId = first.id;
      ids.assetRef = first.ref ?? first.symbol;
    }
  }
  return ids;
}

export async function loader(_: Route.LoaderArgs) {
  const apiKey = process.env.CENTAUR_API_KEY;
  if (!apiKey) return Response.json({ error: "CENTAUR_API_KEY is not configured" }, { status: 400 });

  const ids = await resolveIds(apiKey);

  const probes: Probe[] = [
    { scope: "feed.read", endpoint: "/v2/feed?limit=1" },
    { scope: "events.read", endpoint: "/v2/events?limit=1" },
    { scope: "views.read", endpoint: "/v2/feed?kinds=view&limit=1" },
    { scope: "messages.read", endpoint: "/v2/messages?limit=1" },
    { scope: "summaries.read (channel)", endpoint: "/v2/channel-summaries?limit=1" },
    { scope: "summaries.read (aggregate)", endpoint: "/v2/aggregate-summaries?limit=1" },
    { scope: "summaries.read (activity)", endpoint: "/v2/activity-summaries?limit=1" },
    { scope: "positions.read", endpoint: "/v2/positions?limit=1" },
    { scope: "positions.read (open)", endpoint: "/v2/positions/open?limit=1" },
    { scope: "directory.read (traders)", endpoint: "/v2/traders?limit=1" },
    { scope: "directory.read (assets)", endpoint: "/v2/assets?search=BTC" },
    { scope: "directory.read (instruments)", endpoint: "/v2/instruments?limit=1" },
    { scope: "stats.read (trader activity)", endpoint: "/v2/traders/activity?limit=1" },
    { scope: "stats.read (trader rankings)", endpoint: "/v2/traders/rankings?limit=1" },
    { scope: "theses.read", endpoint: "/v2/theses?limit=1" },
    { scope: "webhooks.manage", endpoint: "/v2/webhooks" },
  ];
  if (ids.traderId) probes.push({ scope: "stats.read (trader stats)", endpoint: `/v2/traders/stats?traderIds=${encodeURIComponent(ids.traderId)}` });
  if (ids.assetId) probes.push({ scope: "stats.read (asset stats)", endpoint: `/v2/assets/stats?assetIds=${encodeURIComponent(ids.assetId)}` });
  else if (ids.assetRef) probes.push({ scope: "stats.read (asset stats)", endpoint: `/v2/assets/stats?assetRefs=${encodeURIComponent(ids.assetRef)}` });

  const results = [];
  for (const probe of probes) {
    const result = await call(apiKey, probe.endpoint);
    results.push({ scope: probe.scope, endpoint: probe.endpoint, status: result.status, ok: result.ok, detail: result.detail });
  }

  const allowed = results.filter(result => result.ok).length;
  const forbidden = results.filter(result => result.status === 403).length;
  const invalid = results.filter(result => result.status === 422).length;
  const other = results.length - allowed - forbidden - invalid;

  // A sample of the live feed, so the operator can see that real data flows.
  const feed = await call(apiKey, "/v2/events?limit=3");
  const feedRows = (feed.body as { data?: { results?: unknown[] } })?.data?.results ?? [];

  return Response.json({
    summary: { probes: results.length, allowed, forbidden, invalidRequest: invalid, other },
    resolvedIds: { traderId: ids.traderId ?? null, assetId: ids.assetId ?? null },
    liveData: { feedStatus: feed.status, feedRows: feedRows.length, sample: feedRows.slice(0, 1) },
    results,
  }, { headers: { "cache-control": "no-store" } });
}
