# Centaur Partner REST API — technical contract

**Research date:** 2026-12-14  
**Status:** Publicly documented contract. Undocumented details are explicitly marked **NOT DOCUMENTED**.  
**Primary contract:** REST **v2** (`https://api.centaur.io/v2`). REST v1 remains available at `https://api.centaur.io/v1`; the old `partners.centaur.io` host is legacy.

> Important: there is **no documented `/v1/evidence` endpoint** on `api.centaur.io`. The evidence surface is the curated feed, trade events, source messages, positions, and generated summaries described below.

## Base URLs

| Surface | Current documented URL | Notes |
|---|---|---|
| REST v2 | `https://api.centaur.io/v2` | Use for new integrations. |
| REST v1 | `https://api.centaur.io/v1` | Existing contract; no retirement date documented. |
| OpenAPI v2 | `https://api.centaur.io/v2/openapi.json` | Machine-readable contract. |
| OpenAPI v1 | `https://api.centaur.io/v1/openapi.json` | Also historically served at `https://api.centaur.io/openapi.json`. |
| Swagger UI v2 | `https://api.centaur.io/v2/docs` | Interactive reference. |
| MCP | `https://mcp.centaur.io/mcp` | OAuth; not an API-key REST endpoint. |
| Health | `https://api.centaur.io/healthz` | `GET /healthz`. |
| Legacy REST host | `https://partners.centaur.io/api/v2`, `https://partners.centaur.io/api/v1` | Migration mapping; use `api.centaur.io` for new work. |
| Legacy MCP host | `https://partners.centaur.io/mcp` | Migrated to `https://mcp.centaur.io/mcp`. |

Sources: [REST overview](https://docs.centaur.io/guides/rest/overview), [API reference overview](https://docs.centaur.io/api-reference/overview), [migration guide](https://docs.centaur.io/guides/migrating-from-partners), [legacy documentation index](https://partners.centaur.io/docs/llms.txt).

## Authentication and access

- REST authenticates with a **Centaur API key** in the header **`x-api-key`**:

  ```http
  GET /v2/events?limit=10 HTTP/1.1
  Host: api.centaur.io
  x-api-key: <CENTAUR_API_KEY>
  ```

  The header is not `Authorization: Bearer ...`.
- Keys are created at `https://app.centaur.io/settings/api-keys` and stored server-side (the docs recommend `CENTAUR_API_KEY`). New keys normally receive all read scopes; `webhooks.manage` additionally requires an active partner account.
- Account must be active and email-verified. Maximum active keys: 5, or the partner tier's documented allowance.
- Documented scopes: `feed.read`, `events.read`, `views.read`, `messages.read`, `summaries.read`, `positions.read`, `directory.read`, `stats.read`, `theses.read`, and `webhooks.manage`. A request outside the key's scope is refused with `403 FORBIDDEN`.
- MCP uses **OAuth sign-in**, not API keys. MCP tools mirror the matching REST reads and response structures. The default MCP quota is 1,000 operations/hour/user; Partner Tier initially 10,000/hour.

Sources: [authentication](https://docs.centaur.io/guides/overview/authentication), [data reads](https://docs.centaur.io/guides/rest/data-reads), [errors and limits](https://docs.centaur.io/api-reference/conventions/errors), [Partner API Terms §3](https://docs.centaur.io/legal/partner-api-terms-of-service), [MCP client setup](https://docs.centaur.io/guides/mcp-agents/client-setup).

## Common response envelope

Historical/list REST success:

```json
{
  "success": true,
  "data": {
    "results": [],
    "meta": {
      "hasMore": false,
      "nextCursor": null,
      "appliedTimeRange": {
        "startTime": "2026-03-01T00:00:00.000Z",
        "endTime": "2026-03-31T23:59:59.999Z"
      },
      "serverTime": "2026-03-31T23:59:59.999Z"
    }
  },
  "requestId": "c8e2c6e4-80dd-4ffc-9d66-4e31bf64c6b8"
}
```

- `data.meta` for feed/events/messages/positions/generated summaries: `hasMore`, `nextCursor`, `appliedTimeRange`, `serverTime`.
- Feed additionally returns `data.meta.dataComputedAt`.
- Open positions, trader directory, and asset discovery: `hasMore`, `nextCursor`, `serverTime` (no applied range).
- Stats/rankings/activity summaries also return `data.filtersApplied` and endpoint-specific metadata.
- Every list/stats response includes `meta.serverTime`, the server's UTC ISO-8601 time. Use it to resolve relative dates.

Source: [query semantics](https://docs.centaur.io/api-reference/conventions/query-semantics), [request/response envelopes](https://docs.centaur.io/api-reference/conventions/request-response-envelopes).

## Endpoints

### `GET /v2/feed` — curated partner feed / source-message groups

**Scope:** `feed.read`. **MCP:** `list_feed`.

Returns presentation-ready groups keyed by opaque Source Message ID. Groups are ordered by source post time, newest first. It covers a rolling **seven-day** feed window.

**Query parameters**

- `traderIds`: positive integer trader IDs; comma-separated or repeated; maximum 200 entries.
- `traderRefs`: trader slugs; mutually exclusive with `traderIds`; maximum 200.
- `assetIds`: positive integer asset IDs; maximum 200.
- `assetRefs`: asset slug, ticker, legacy symbol, or instrument ticker/alias/FIGI; mutually exclusive with `assetIds`; maximum 200.
- `assetClass`: `crypto|stocks|indices|commodities|fx`.
- `startTime`, `endTime`: inclusive ISO-8601 bounds on **source-message post time**. `startTime` is clamped to the rolling seven-day window; `endTime` defaults to request time.
- `limit`: source-message groups, default **20**, maximum **100**.
- `cursor`: scroll-back cursor from `meta.nextCursor`; mutually exclusive with `since`.
- `since`: change-feed token from `meta.nextCursor`; returns groups changed after its ingestion watermark; mutually exclusive with `cursor`.
- `kinds`: `trade` (REST default), `view`, or `trade,view`. MCP defaults to both kinds.

**Result fields**

- Group: `id` (opaque Source Message ID), `writtenAt`, `source`, `trader`, `events`, `views`.
- `source`: `platform` (`TELEGRAM` or `X`), `url` (nullable), `text`, `attachments`, `identity`.
- `source.identity`: `platform`, `sourceIdentityId`, `displayName`, `handle`, `avatarUrl`, `profileUrl`, `audienceCount`.
- `trader`: `id`, `name`, `slug`, `avatarUrl`.
- Embedded event: `id`, `type`, `direction`, `price`, `quoteSymbol`, `timeOfEvent`, `assumed`, `retrospective`, `autoGenerated`, `positionId`, `traderId`, `assetId`, `messageId`, `priceStatus`, `priceQuotedAt`, `priceInstrumentId`, and `asset` summary (`id`, `name`, `symbol`, `slug`, `logoUrl`).
- Trade view (beta): `id`, `direction`, `traderId`, `assetId`, `asset`. It has no event time, price, or position.

The feed suppresses several unsupported/inferred event classes. A group can include a lone inferred open with `assumed: true`; auto-generated closes, instant opens created at a close, duplicate assumed opens, and positions lasting 60 seconds or less are excluded.

**Polling semantics:** for `since`, upsert whole groups by group `id`. Source enrichment alone does not advance the watermark. Every successful poll returns a next token, even with no groups. `since` does not report deleted groups.

Sources: [endpoint reference](https://docs.centaur.io/api-reference/v2/feed/list-the-curated-partner-feed), [partner feed guide](https://docs.centaur.io/guides/rest/feed), [webhook payload examples (same group shape)](https://docs.centaur.io/guides/rest/webhook-events).

### `GET /v2/events` — trade events

**Scope:** `events.read`. **MCP:** `list_events`.

Event types are `open`, `close`, `increase`, `decrease`; direction is `long` or `short`.

**Query parameters**

- `traderIds`, `traderRefs`, `assetIds`, `assetRefs` as above (maximum 200 per field).
- `directions`: `long` and/or `short`.
- `types`: `open|close|increase|decrease`.
- `positionIds`: 1–200 positive position IDs.
- `startTime`, `endTime`: inclusive ISO-8601 event-time bounds.
- `window`: exact UTC `[gte,lt)` event-time interval, JSON-encoded in REST; cannot combine with `startTime`/`endTime`.
- `limit`: maximum 200 rows.
- `cursor`: forward cursor from `meta.nextCursor`.

**Result fields:** `id`, `type`, `direction`, `price` (nullable), `quoteSymbol` (nullable), `timeOfEvent`, `assumed`, `retrospective`, `autoGenerated`, `positionId`, `traderId`, `assetId`, `messageId` (nullable opaque Source Message ID), `priceStatus` (`final|provisional|null`), `priceQuotedAt` (nullable), `priceInstrumentId` (nullable). Event rows are compact entity references, not nested trader/asset/source objects.

The docs state new/deleted events appear within about 10 seconds and corrections within about 2 minutes. Client-facing applications should hide `autoGenerated: true` events first; remaining assumed events may be shown.

Sources: [endpoint reference](https://docs.centaur.io/api-reference/v2/events/list-trading-events), [trade-event methodology](https://docs.centaur.io/methodology/trade-events), [data reads](https://docs.centaur.io/guides/rest/data-reads).

### `GET /v2/messages` — source-message feed

**Scope:** `messages.read`. **MCP:** `list_messages`.

**Query parameters:** `traderIds`, `traderRefs`, `ids` (opaque Source Message IDs), `sourcePlatforms` (`TELEGRAM|X`), `startTime`, `endTime`, `limit` (maximum 200), `cursor`. Asset, direction, and event-type filters are explicitly unsupported.

**Result fields:** `traderId`, `id`, `source`.

- `source.platform`.
- `source.identity`: `platform`, `sourceIdentityId`, `displayName`, `handle`, `avatarUrl`, `profileUrl`, `audienceCount`.
- `source.preview`: `platform`, `writtenAt`, `url` (nullable original URL), `text` (nullable), `attachments`, `isEdited`, `isReply`, `isQuote`, `isRepost`.
- Attachment objects contain `type` and `url`.

Source text is stored Telegram HTML or escaped X text. Sanitize/strip it before display; never inject it as raw HTML.

Source: [endpoint reference](https://docs.centaur.io/api-reference/v2/messages/list-source-message-feed).

### `GET /v2/positions` — position history

**Scope:** `positions.read`. **MCP:** `list_positions`.

Returns open and closed position history, ordered by position **open time**, newest first.

**Query parameters:** `traderIds`, `traderRefs`, `assetIds`, `assetRefs`, `directions`, `startTime`, `endTime` (both select positions by open time), `positionIds`, `limit` (maximum 200), `cursor`.

**Result fields:** `id`, `direction`, `openAt`, `openPrice` (nullable), `openPriceStatus` (`final|provisional|null`), `openPriceQuotedAt` (nullable), `openPriceInstrumentId` (nullable), `quoteSymbol` (nullable), `traderId`, `assetId`, `timeBasedPerformances`.

`timeBasedPerformances` contains nullable `1D`, `7D`, and `30D` objects. Each contains `window`, `status`, `returnPercentage` (nullable). There is no public 3D window and no public close-return mode.

**Close lifecycle:** this endpoint's documented row schema does **not** expose a `closedAt`, close price, or explicit `state` field. Open versus closed is available through the separate open-position endpoint and the newer selection endpoint; close actions are represented by event `type: "close"`. A close timestamp in the ordinary `GET /v2/positions` row is **NOT DOCUMENTED**.

Source: [endpoint reference](https://docs.centaur.io/api-reference/v2/positions/list-positions), [position query guide](https://docs.centaur.io/guides/rest/positions-and-evidence), [glossary](https://docs.centaur.io/methodology/glossary).

### `GET /v2/positions/open` — current open positions

**Scope:** `positions.read`. **MCP:** `list_open_positions`.

**Query parameters:** `traderIds`, `traderRefs`, `assetIds`, `assetRefs`, `directions`, `limit` (maximum 200), `cursor`. It does **not** accept `startTime` or `endTime`.

**Result fields:** `id`, `direction`, `openAt`, `openPrice` (nullable), `openPriceStatus`, `openPriceQuotedAt`, `openPriceInstrumentId`, `quoteSymbol`, `currentPrice` (nullable), `currentReturnPercentage` (nullable), `traderId`, `assetId`.

`currentReturnPercentage` is live mark-to-market return when both current and entry prices exist; null means unknown, not zero. No separate `priceAsOf` timestamp is exposed.

Source: [endpoint reference](https://docs.centaur.io/api-reference/v2/positions/list-open-positions), [response envelopes](https://docs.centaur.io/api-reference/conventions/request-response-envelopes).

### `POST /v2/positions/query` — complete position selection (state/lifecycle-aware)

**Scope:** `positions.read`. **MCP:** `screen_positions`.

This is the documented way to select explicitly `open`, `closed`, or `any` state and to count/page/rank a complete eligible selection.

**JSON body highlights**

- `positions`: required; `state` (`open|closed|any`), optional `positionIds`, `assetIds`, `direction`, `openedAt: {gte,lt}`.
- `result`: required; `kind` (`count|page|top`), optional `limit`, `cursor`.
- `cohort`: optional `traderIds`, `signalVisibility`.
- `measure`: optional metric (`current_return_pct` or `fixed_window_return_pct` with `horizon` `1D|7D|30D`).
- `value`, `order`, `priceCoverage` (`require_complete|allow_partial`), `fixedWindows`, and `include` (`opening_sources`) can constrain ranking/valuation.

The response exposes `data.context` (method, selection, measures, completeness), `data.rows`, and pagination/context metadata. Counts happen before pagination; `top` ranks the entire selected population. `opening_sources` returns the earliest active opening reference; source text still requires `GET /v2/messages` / `list_messages`. The documented request-body selection limit is 4 MB; a body over the selection limit returns `413`.

Source: [endpoint reference](https://docs.centaur.io/api-reference/v2/positions/count-page-or-rank-a-complete-position-selection), [complete positions and evidence](https://docs.centaur.io/guides/rest/positions-and-evidence).

### `GET /v2/traders` — trader directory/profile identities

**Scope:** `directory.read`. **MCP:** `list_trader_directory`.

**Query parameters:** `search` (name, slug, source display name, handle, or profile URL), `traderIds`, `traderRefs`, `sourcePlatforms`, `limit` (maximum 200), `cursor`.

**Result fields:** `id`, `name`, `slug` (nullable), `avatarUrl` (nullable), `source` (nullable) with `platform`, `sourceIdentityId`, `displayName`, `handle`, `avatarUrl`, `profileUrl`, `audienceCount`. A trader has at most one assigned source; a null source means no assignment.

This is identity lookup, not a complete profile. Performance comes from stats; activity counts from `/traders/activity`; positions from the position reads.

Source: [endpoint reference](https://docs.centaur.io/api-reference/v2/discovery/list-trader-identities), [trader directory migration](https://docs.centaur.io/guides/rest/trader-directory-migration).

### `GET /v2/traders/activity` — trader activity counts

**Scope:** `stats.read` and signal visibility. **MCP:** `list_trader_activity`.

**Query parameters:** `search`, `traderIds`, `traderRefs`, `assetIds`, `assetRefs`, `sourcePlatforms`, `startTime`, `endTime` (inclusive position-open bounds), `minPositionCount` (default 3; 0 includes zero-position traders), `limit`, `cursor`.

**Result fields:** `traderId`, `positionCount`; plus `data.filtersApplied` and pagination metadata. Rows are ordered alphabetically by trader name, not by count.

Source: [endpoint reference](https://docs.centaur.io/api-reference/v2/discovery/list-trader-activity).

### `GET /v2/traders/stats` — trader profile stats

**Scope:** `stats.read`. **MCP:** `list_trader_stats`.

Requires exactly one non-empty of `traderIds` or `traderRefs`. Optional filters: `assetIds`, `assetRefs`, `sourcePlatforms`, `direction`, `startTime`, `endTime`.

**Result fields**

- `traderId`.
- `source`: `platform`, `sourceIdentityId`, `displayName`, `handle`, `avatarUrl`, `profileUrl`, `audienceCount`.
- `tags[]`: `category`, `name`.
- `summary.timeBasedPerformances`: `1D`, `7D`, `30D`.
- `summary.assetFocus[]` (exact inner fields are **NOT DOCUMENTED** in the endpoint page excerpt).
- `summary.directionBias`: `label` (`long|short|neutral`), `longCount`, `shortCount`, `longPercentage`, `shortPercentage`.

Metadata includes `requestedTraderIds`, `missingTraderIds`, `serverTime`; reference requests also include `requestedTraderRefs` and `missingTraderRefs`. Missing/inaccessible stats do not produce `404`.

Source: [endpoint reference](https://docs.centaur.io/api-reference/v2/stats/list-trader-stats), [query semantics — stats reads](https://docs.centaur.io/api-reference/conventions/query-semantics#stats-reads).

### `GET /v2/traders/rankings` — trader rankings

**Scope:** `stats.read`. **MCP:** `rank_traders`.

**Query parameters:** `metric` (`event_count` default, `position_count`, `win_rate`, `avg_return`, `median_return`, `sharpe_ratio`), `assetIds`, `assetRefs`, `direction`, `timeBasedPerformanceWindow` (`1D|7D|30D`, default 30D), `minPositions` (default 3; 0 includes all), `startTime`, `endTime`, `limit` (default 10, maximum 50). No cursor/pagination.

**Result fields:** `traderId`, `rank`, `metricValue`, `eventCount`, `positionCount`, `directionBias` (`label`, `longCount`, `shortCount`, `longPercentage`, `shortPercentage`), and nullable `timeBasedPerformance` with `window`, `averageReturnPercentage`, `medianReturnPercentage`, `winRatePercentage`, `sharpeRatio`, `positionsCount`. `data.meta.totalCandidates` reports the candidate population.

Source: [endpoint reference](https://docs.centaur.io/api-reference/v2/rankings/rank-traders).

### `GET /v2/activity-summaries` — message/event activity summaries

**Scope:** `stats.read`. **MCP:** `summarize_message_activity`.

Deterministic counts over a UTC window, grouped by trader or overall and bucketed by `hour`, `day`, or `week`. This is evidence-grade counting, not a generated narrative.

Response includes `data.results` groups/buckets and `data.meta.totalMessages`, `data.meta.totalEvents`, `serverTime`; `data.filtersApplied` contains applied bounds. Empty buckets are omitted. Exact per-bucket field names are **NOT DOCUMENTED** in the accessible reference excerpt.

Source: [endpoint reference](https://docs.centaur.io/api-reference/v2/rankings/summarize-message-and-event-activity), [data reads](https://docs.centaur.io/guides/rest/data-reads).

### `GET /v2/assets` — asset/symbol resolution and directory

**Scope:** `directory.read`. **MCP:** `list_assets`.

**Query parameters:** `assetClass`, `search` (asset name/slug or instrument ticker/name/alias), `assetIds`, `assetRefs`, `traderIds`, `traderRefs`, `limit` (maximum 200), `cursor`.

**Result fields:** `id`, `name`, `symbol` (legacy symbol), `slug` (nullable), `logoUrl`, `assetClass` (`crypto|equities|commodities|fx|other`), `resolvedAssetClass` (`crypto|stocks|indices|commodities|fx|other`), `instruments[]`, `matchedInstrumentId` (nullable).

Each instrument contains `id`, `assetId`, `ticker`, `name`, `assetClass`, `isMain`, `compositeFigi` (nullable), `shareClassFigi` (nullable). Instrument IDs are a separate ID space from asset IDs.

To resolve BTC: call `GET /v2/assets?search=BTC`, then use the returned asset `id` with `assetIds` on events/positions/etc. `assetRefs=BTC` can also select by slug/ticker/legacy symbol directly.

Source: [endpoint reference](https://docs.centaur.io/api-reference/v2/discovery/list-assets), [find asset and trader IDs](https://docs.centaur.io/integrations/find-ids).

### `GET /v2/instruments` — instrument directory

**Scope:** `directory.read`. **MCP:** `list_instruments`.

Lists instrument tickers belonging to an asset (for example VOO or SPY under the S&P 500 asset). Parameters include `instrumentIds`, `instrumentRefs` (ticker/alias/FIGI), `assetIds`, `assetRefs`, `search`, `limit`, `cursor`. Results include `id`, `assetId`, `ticker`, `name`, `assetClass`, `isMain`, and FIGI fields. Exact complete field list beyond those documented identifiers is **NOT DOCUMENTED** in the accessible excerpt.

Source: [endpoint reference](https://docs.centaur.io/api-reference/v2/discovery/list-instruments).

### `GET /v2/assets/stats` — asset stats

**Scope:** `stats.read`. **MCP:** `list_asset_stats`.

Requires exactly one non-empty of `assetIds` or `assetRefs`; optional asset/trader/platform/direction/time filters as applicable. It returns aggregate market positioning, asset performance data, and top trader IDs. Exact complete result field names are **NOT DOCUMENTED** in the accessible excerpt; metadata includes `requestedAssetIds`, `missingAssetIds`, and `serverTime` (plus reference equivalents for ref requests).

Source: [endpoint reference](https://docs.centaur.io/api-reference/v2/stats/list-asset-stats).

### `GET /v2/channel-summaries` — generated channel narratives

**Scope:** `summaries.read`. **MCP:** `list_channel_summaries`.

**Query parameters:** `startTime`, `endTime`, `limit`, `cursor`, `includeLowSignal` (default false; only `safe` summaries by default).

**Result fields:** `id`, `traderId`, `windowStart`, `windowEnd`, `generatedAt`, `status` (`safe|low_signal`), `overview`, `keyInsights[]`, `marketBias` (`bullish|bearish|mixed|neutral|unclear`), `mentionedAssets[]` (`symbol`, `name`, `stance`, `confidence`).

Selection uses Source Window overlap (`windowEnd > startTime` and `windowStart < endTime`). It exposes a trader ID for continuity, not channel identity or raw source material.

Source: [endpoint reference](https://docs.centaur.io/api-reference/v2/channel-summaries/list-generated-channel-narrative-summaries).

### `GET /v2/aggregate-summaries` — generated aggregate narratives

**Scope:** `summaries.read`. **MCP:** `list_aggregate_summaries`.

**Query parameters:** `startTime`, `endTime`, `limit`, `cursor`, `includeLowSignal` (default false).

**Result fields:** `id`, `windowStart`, `windowEnd`, `generatedAt`, `status` (`safe|low_signal`), `headline`, `overview`, `dominantNarratives[]`, `contrarianTheses[]`, `marketDrivers[]`, `assetSentiment[]` (`symbol`, `name`, `discussionRank`, `sentiment`, `intensity`, `thesis`, `drivers[]`, `contrarianAngle`, `confidence`), `risks[]`, `coverage` (`eligibleSourceCount`, `activeSourceCount`, `messageCount`, `attachmentCount`).

Selection uses Aggregate Window overlap. Results expose coverage counts, not source trader/channel identities.

Source: [endpoint reference](https://docs.centaur.io/api-reference/v2/aggregate-summaries/list-generated-aggregate-narrative-summaries).

## Pagination

- List endpoints use **forward-only cursor pagination**: `limit` plus `cursor`.
- General list maximum: **200 rows**. Partner feed: default **20**, maximum **100 source-message groups**.
- Advance with `data.meta.nextCursor`; `data.meta.hasMore` says whether another page exists.
- Pages are not frozen snapshots. A cursor remains usable if matching rows disappear, but those rows are absent from later pages.
- There is no page-number pagination and no documented offset parameter.
- Feed also supports `since` change polling with whole-group upsert semantics; `cursor` and `since` are mutually exclusive. A feed may return `nextCursor` even when `hasMore` is false so the token can become the next `since`.
- Rankings and activity summaries do not paginate: maximum 50 rows/groups.
- Historical reads may apply a bounded default time window when bounds are omitted; use `meta.appliedTimeRange` to learn the actual bounds.
- Time semantics: feed/events/messages select rows in the window; positions select by **open time**; summaries select by window overlap; open positions accept no time bounds.

Sources: [query semantics](https://docs.centaur.io/api-reference/conventions/query-semantics), [partner feed guide](https://docs.centaur.io/guides/rest/feed), [errors and limits](https://docs.centaur.io/api-reference/conventions/errors).

## Rate limits and result limits

### REST request allowance

- Default: **1,000 requests per API key per rolling one-hour window**. Wording: the allowance is “refilled in full one hour after the previous refill.”
- Limits can vary by account and environment.
- Exhaustion: HTTP `429`, error code `RATE_LIMITED`; `Retry-After` may be present. Use backoff.
- Partner API Terms repeat the default as 1,000 requests per rolling one-hour window per key.

### Result/query limits

- General list page: 200 rows.
- Partner feed: 100 groups (default 20).
- Each `traderIds`, `traderRefs`, `assetIds`, `assetRefs` field: 200 non-empty entries including duplicates; larger input fails, never truncates.
- Event `positionIds`: 1–200 IDs.
- Rankings/activity summaries: 50 rows/groups, no pagination.
- Activity-summary window: at most 168 intervals of `hour|day|week`; otherwise `422 BUCKET_LIMIT_EXCEEDED`.
- Performance ranking `startTime` must precede the evaluation window by at least that window.
- Public position performance windows: only `1D`, `7D`, `30D`.
- Source-evidence POST selection request body: 4 MB; source-message query pages allow up to 100 messages.
- Partner API Terms additionally state: maximum 200 identifiers per statistics batch; aggregate results at most 50 rows/groups without pagination.

### MCP quota

- Default 1,000 operations/hour per Centaur user, shared across clients.
- Partner Tier initially 10,000 operations/hour.
- Schema-valid calls consume one operation; authentication/discovery/validation/quota rejection consumes none.

Sources: [errors and limits](https://docs.centaur.io/api-reference/conventions/errors), [Partner API Terms §6](https://docs.centaur.io/legal/partner-api-terms-of-service), [source evidence guide](https://docs.centaur.io/guides/rest/source-evidence).

## Error semantics

REST error envelope:

```json
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Unauthorized"
  },
  "requestId": "3d66726f-3fd9-4592-a88d-b1e076eb5f22"
}
```

`error.details` is optional structured detail.

| HTTP | Documented code | Meaning |
|---|---|---|
| 400 | `INVALID_CURSOR` | Malformed pagination cursor. |
| 401 | `UNAUTHORIZED` | API key missing or invalid. |
| 401 | `API_KEY_OWNER_INELIGIBLE` | Owner inactive or email unverified. |
| 403 | `FORBIDDEN` | Missing scope/permission. |
| 403 | `PARTNER_SUSPENDED` | Partner account suspended. |
| 403 | `PARTNER_REQUIRED` | Webhook-only route requires partner account. |
| 422 | `VALIDATION_ERROR` | Invalid/conflicting parameters, such as `cursor` + `since`, or IDs + refs. |
| 422 | `AMBIGUOUS_IDENTIFIER` | Reference matches multiple entities; details include `entity`, `ref`, `candidates`. |
| 422 | `BUCKET_LIMIT_EXCEEDED` | Activity summary spans too many intervals. |
| 429 | `RATE_LIMITED` | Request allowance exhausted. |
| 503 | `AUTHENTICATION_UNAVAILABLE` | Authentication service temporarily unavailable; may include `Retry-After`. |

For the newer position-selection endpoint, additional documented statuses include `413` request body/selection limit, `503` position selection temporarily unavailable, and `504` execution limit exceeded. Missing or inaccessible stats IDs do not return 404; they appear in response metadata. Preserve `requestId` in logs/support requests.

Sources: [errors and limits](https://docs.centaur.io/api-reference/conventions/errors), [generated event endpoint errors](https://docs.centaur.io/api-reference/v2/events/list-trading-events), [position-query endpoint](https://docs.centaur.io/api-reference/v2/positions/count-page-or-rank-a-complete-position-selection).

## Evidence attribution model

1. **Stable public source handle:** a source message has an opaque, platform-agnostic `id` (the Source Message ID). An event links to it through nullable `messageId`. The same ID can be hydrated directly with `GET /v2/messages?ids=<id>`.
2. **Message payload:** `source.preview.writtenAt` is the original post timestamp; `source.preview.url` is the original message URL when available; `source.preview.text` is the stored post text; `source.preview.attachments[]` exposes attachment `type` and `url`; flags identify edit/reply/quote/repost.
3. **Platform and author/channel:** `source.platform` is `TELEGRAM` or `X`. `source.identity.sourceIdentityId` is an opaque platform-scoped account/channel identity; `displayName`, `handle`, `avatarUrl`, `profileUrl`, and `audienceCount` describe that account/channel when available.
4. **Trader attribution:** message rows contain `traderId`; trader directory resolves it to `name`, `slug`, `avatarUrl`, and assigned `source`.
5. **Feed grouping:** feed group `id` is the Source Message ID, `writtenAt` is post time, and `source` embeds the post context alongside `trader`, `events`, and `views`.
6. **No universal `attribution` string:** there is no documented generic `attribution` field in the REST event/message/feed schemas. Attribution is represented structurally by trader/source identity fields. A free-form attribution label is **NOT DOCUMENTED**.
7. **Source content restrictions:** the Partner API Terms require source content to be displayed unaltered, with author attribution and the original-post link when available.

Sources: [source message endpoint](https://docs.centaur.io/api-reference/v2/messages/list-source-message-feed), [trade-event methodology](https://docs.centaur.io/methodology/trade-events), [glossary](https://docs.centaur.io/methodology/glossary), [source transparency](https://docs.centaur.io/platform/source-transparency), [Partner API Terms §4.2](https://docs.centaur.io/legal/partner-api-terms-of-service).

## Sample data (no account)

Yes. Sample data is documented and requires no account:

- **Interactive live demo URL:** `https://demo.centaur.io/` (the widget docs' “Open the live demo”).
- **Sample widget SDK:** `https://widgets.centaur.io/v1/sdk.js`, with `mode: 'sample'`; sample mode shows fictional traders/posts and a “Sample data” band.
- **API starter app:** `https://github.com/centaur-io/centaur-api-examples`; after `npm ci && npm run dev`, open `http://localhost:3000`. The app uses local fictional fixtures labelled “Sample data”.

A public **REST sample endpoint/base URL** is **NOT DOCUMENTED**. The sample starter app does not fall back to sample data when a live key is missing or invalid.

Sources: [embed widgets](https://docs.centaur.io/integrations/widgets), [build with the API](https://docs.centaur.io/integrations/api-quickstart), [authentication](https://docs.centaur.io/guides/overview/authentication).

## MCP relationship to REST

- MCP server URL: `https://mcp.centaur.io/mcp`; authentication is OAuth, not `x-api-key`.
- MCP tools use the same parameter names and matching result structures as REST. Examples: `list_feed` ↔ `GET /v2/feed`, `list_events` ↔ `GET /v2/events`, `list_messages` ↔ `GET /v2/messages`, `list_positions` ↔ `GET /v2/positions`, `list_open_positions` ↔ `GET /v2/positions/open`, `list_trader_directory` ↔ `GET /v2/traders`, `list_trader_activity` ↔ `GET /v2/traders/activity`, `list_trader_stats` ↔ `GET /v2/traders/stats`, `rank_traders` ↔ `GET /v2/traders/rankings`, `list_assets` ↔ `GET /v2/assets`, `list_instruments` ↔ `GET /v2/instruments`, `list_asset_stats` ↔ `GET /v2/assets/stats`, `summarize_message_activity` ↔ `GET /v2/activity-summaries`, `list_channel_summaries` ↔ `GET /v2/channel-summaries`, and `list_aggregate_summaries` ↔ `GET /v2/aggregate-summaries`.
- MCP list structured content has the same `results` and `meta` shape as REST. MCP stats tools also expose `filtersApplied`. MCP errors use the MCP response model rather than the REST error envelope.
- MCP quota is separate from the REST key allowance (see limits above).

Sources: [API reference overview](https://docs.centaur.io/api-reference/overview), [data reads](https://docs.centaur.io/guides/rest/data-reads), [errors and limits](https://docs.centaur.io/api-reference/conventions/errors), [MCP client setup](https://docs.centaur.io/guides/mcp-agents/client-setup).

## Explicit `NOT DOCUMENTED` list

- `GET /v1/evidence` (or any `/evidence`) endpoint on `api.centaur.io`.
- A generic REST evidence-reference object with fields such as `attribution`, `observedAt`, or `complete`; REST uses the schemas documented above.
- Exact close timestamp (`closedAt`), close price, or explicit open/closed `state` on ordinary `GET /v2/positions` rows.
- Position size/notional, leverage, exchange execution venue, wallet/account, and trader order-fill details.
- A public endpoint returning raw platform-native message IDs as the stable public message identity (the docs distinguish those from opaque Source Message IDs).
- A free-form attribution/display-name field on events; attribution is structural.
- A public, account-free REST sample endpoint/base URL.
- Exact account-specific request quotas beyond the documented default (accounts/environments may differ).
- Exact complete inner fields of `summary.assetFocus` in trader stats, exact complete asset-stats row fields, exact complete instrument row fields beyond documented identifiers, and exact activity-summary bucket fields.
- Per-endpoint concrete rate limits other than the general 1,000 requests/key/rolling-hour default.
- Cursor encoding/structure and token lifetime.
- Whether `page`/`offset` pagination is supported (it is not documented; only forward cursors are documented).
