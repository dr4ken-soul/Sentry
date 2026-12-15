import type { Route } from "./+types/api.centaur-scopes";

/**
 * TEMPORARY diagnostic: reports which Centaur scopes the configured API key
 * can actually reach.
 *
 * The key is never returned or logged. This is a capability probe only: it
 * calls each documented read endpoint and reports the HTTP status, so the
 * operator can confirm the key's access without exposing the credential.
 */

const PROBES: Array<{ scope: string; endpoint: string }> = [
  { scope: "feed.read", endpoint: "/v2/feed?limit=1" },
  { scope: "events.read", endpoint: "/v2/events?limit=1" },
  { scope: "views.read", endpoint: "/v2/feed?kinds=view&limit=1" },
  { scope: "messages.read", endpoint: "/v2/messages?limit=1" },
  { scope: "summaries.read", endpoint: "/v2/channel-summaries?limit=1" },
  { scope: "summaries.read (aggregate)", endpoint: "/v2/aggregate-summaries?limit=1" },
  { scope: "summaries.read (activity)", endpoint: "/v2/activity-summaries?limit=1" },
  { scope: "positions.read", endpoint: "/v2/positions?limit=1" },
  { scope: "positions.read (open)", endpoint: "/v2/positions/open?limit=1" },
  { scope: "directory.read (traders)", endpoint: "/v2/traders?limit=1" },
  { scope: "directory.read (assets)", endpoint: "/v2/assets?search=BTC" },
  { scope: "directory.read (instruments)", endpoint: "/v2/instruments?limit=1" },
  { scope: "stats.read (trader stats)", endpoint: "/v2/traders/stats?limit=1" },
  { scope: "stats.read (trader activity)", endpoint: "/v2/traders/activity?limit=1" },
  { scope: "stats.read (trader rankings)", endpoint: "/v2/traders/rankings?limit=1" },
  { scope: "stats.read (asset stats)", endpoint: "/v2/assets/stats?asset=BTC&limit=1" },
  { scope: "theses.read", endpoint: "/v2/theses?limit=1" },
  { scope: "webhooks.manage", endpoint: "/v2/webhooks" },
];

export async function loader(_: Route.LoaderArgs) {
  const apiKey = process.env.CENTAUR_API_KEY;
  if (!apiKey) return Response.json({ error: "CENTAUR_API_KEY is not configured" }, { status: 400 });

  const base = process.env.CENTAUR_API_BASE_URL ?? "https://api.centaur.io";
  const results = [];
  for (const probe of PROBES) {
    try {
      const response = await fetch(`${base}${probe.endpoint}`, {
        headers: { "x-api-key": apiKey, accept: "application/json" },
        signal: AbortSignal.timeout(15000),
      });
      let detail = "";
      try {
        const body = await response.json() as { error?: { code?: string; message?: string } };
        if (body?.error?.code) detail = String(body.error.code);
        else if (body?.error?.message) detail = String(body.error.message).slice(0, 120);
      } catch {
        detail = response.statusText;
      }
      results.push({
        scope: probe.scope,
        endpoint: probe.endpoint,
        status: response.status,
        ok: response.ok,
        detail: response.ok ? "" : detail,
      });
    } catch (error) {
      results.push({
        scope: probe.scope,
        endpoint: probe.endpoint,
        status: 0,
        ok: false,
        detail: error instanceof Error ? error.message.slice(0, 120) : "request failed",
      });
    }
  }

  const allowed = results.filter(result => result.ok).length;
  const forbidden = results.filter(result => result.status === 403).length;
  return Response.json({
    summary: { probes: results.length, allowed, forbidden, other: results.length - allowed - forbidden },
    results,
  }, { headers: { "cache-control": "no-store" } });
}
