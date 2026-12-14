# CoinGecko API technical contract for Sentry pair-candidate discovery

**Research date:** 2026-12-14  
**Scope:** CoinGecko Demo and paid Pro API (Basic / Analyst / Lite / Pro / Pro+ / Enterprise).  
**Use case:** Sentry uses CoinGecko only to discover candidate crypto pairs for a curated registry. Prices, volumes, logos, and raw payloads are transient inputs and must not become durable Sentry records.

> **Scope note:** CoinGecko does not document one global endpoint that returns every spot pair from every CEX in one response. The closest documented ticker endpoint is `GET /exchanges/{id}/tickers`, called once per exchange ID discovered with `GET /exchanges/list`. See section 8.

## 1. Base URLs and authentication

### 1.1 Demo / public API

- **Root URL:** `https://api.coingecko.com/api/v3`
- **Recommended header:** `x-cg-demo-api-key: <API_KEY>`
- **Query-string alternative:** `x_cg_demo_api_key=<API_KEY>`
- Example:

```http
GET https://api.coingecko.com/api/v3/ping
x-cg-demo-api-key: YOUR_API_KEY
```

Official sources:

- https://docs.coingecko.com/demo/reference/authentication
- https://docs.coingecko.com/docs/data-delivery-methods

### 1.2 Paid Pro API

- **Root URL:** `https://pro-api.coingecko.com/api/v3`
- **Recommended header:** `x-cg-pro-api-key: <API_KEY>`
- **Query-string alternative:** `x_cg_pro_api_key=<API_KEY>`
- Example:

```http
GET https://pro-api.coingecko.com/api/v3/ping
x-cg-pro-api-key: YOUR_API_KEY
```

Official source: https://docs.coingecko.com/reference/authentication

CoinGecko recommends the header and says to keep the key in the backend, injecting it through a proxy; query-string authentication risks exposing the key in logs or browser history.

### 1.3 Header-name precision

| Environment | Documented header | Documented query parameter |
|---|---|---|
| Demo / free key | `x-cg-demo-api-key` | `x_cg_demo_api_key` |
| Paid Pro API | `x-cg-pro-api-key` | `x_cg_pro_api_key` |
| Generic `x-cg-api-key` | **NOT DOCUMENTED** as a valid authentication name | **NOT DOCUMENTED** |

Using a Pro key on the Demo root, or a Demo key on the Pro root, is an invalid-key-type error (`10010` or `10011`). Source: https://docs.coingecko.com/docs/errors-and-rate-limits

### 1.4 Key creation and portal

- **Developer Dashboard / API keys:** https://www.coingecko.com/en/developers/dashboard#api-keys
- **Direct dashboard URL:** https://www.coingecko.com/en/developers/dashboard
- In the dashboard, choose **+ Add New Key**.
- **Plans / pricing:** https://www.coingecko.com/en/api/pricing

Official source: https://docs.coingecko.com/docs/setting-up-your-api-key

## 2. Endpoint contract

All paths below are relative to the applicable `/api/v3` root. Unless stated otherwise, the method is `GET`, authentication is required, and successful responses use `200 application/json`.

### 2.1 Recently added coins (“new tickers”)

**Endpoint:** `GET /coins/list/new`  
**Plan:** Analyst, Lite, Pro, Pro+, and Enterprise only. It is not in the Demo endpoint list and is not a Basic-plan endpoint.

**Query parameters:** none documented. The endpoint returns the latest 200 recently listed coins in one response.

**Response:** array of objects:

| Field | Type | Meaning |
|---|---|---|
| `id` | string | CoinGecko coin ID |
| `symbol` | string | Coin symbol |
| `name` | string | Coin name |
| `activated_at` | integer | UNIX timestamp when activated on CoinGecko |

Source: https://docs.coingecko.com/reference/coins-list-new

### 2.2 Coin data by one coin ID

**Endpoint:** `GET /coins/{id}`  
**Path parameter:** `id` (required), from `/coins/list`.

**Query parameters:**

| Parameter | Required | Default | Notes |
|---|---:|---|---|
| `localization` | no | `true` | Include localized names |
| `tickers` | no | `true` | Include embedded ticker data |
| `market_data` | no | `true` | Include market data |
| `community_data` | no | — | Deprecated; no effect since 2026-08-28 |
| `developer_data` | no | — | Deprecated; no effect since 2026-08-28 |
| `sparkline` | no | `false` | Include seven-day sparkline |
| `include_categories_details` | no | `false` | Include category details |
| `dex_pair_format` | no | `contract_address` | `contract_address` or `symbol` |

Embedded `tickers` are limited to 100 items. The response's top-level fields include `id`, `symbol`, `name`, `image`, `last_updated`, `market_data`, and `tickers`. Ticker fields are listed in section 2.4.

Source: https://docs.coingecko.com/reference/coins-id

### 2.3 Coins list with market data

**Endpoint:** `GET /coins/markets`

**Query parameters:**

| Parameter | Required | Default / valid values |
|---|---:|---|
| `vs_currency` | yes in the OpenAPI contract | `usd`; target currency |
| `ids` | no | comma-separated IDs; maximum 250 IDs/request |
| `names` | no | comma-separated names; URL-encode spaces |
| `symbols` | no | comma-separated symbols |
| `include_tokens` | no | `top` (default) or `all`; `all` works only with `symbols` and is limited to 50 symbols/request |
| `category` | no | category ID |
| `order` | no | default `market_cap_desc`; `market_cap_asc`, `market_cap_desc`, `volume_asc`, `volume_desc`, `id_asc`, `id_desc` |
| `per_page` | no | default 100; valid 1–250 |
| `page` | no | default 1 |
| `sparkline` | no | default `false` |
| `price_change_percentage` | no | comma-separated subset of `1h`, `24h`, `7d`, `14d`, `30d`, `200d`, `1y` |
| `locale` | no | default `en`; documented language enum |
| `precision` | no | `full` or decimal places `0`–`18` |
| `include_rehypothecated` | no | default `false`; adds `market_cap_rank_with_rehypothecated` |

If several lookup filters are supplied, documented priority is `category` > `ids` > `names` > `symbols`. Omitting all lookup filters returns the top coins by market cap.

**Response:** array whose documented fields include `id`, `symbol`, `name`, `image`, `current_price`, `market_cap`, `market_cap_rank`, `total_volume`, `last_updated`, and optional sparkline/change fields. This endpoint does **not** return per-market tickers.

Source: https://docs.coingecko.com/reference/coins-markets

### 2.4 Coin tickers by coin ID (CEX and DEX)

**Endpoint:** `GET /coins/{id}/tickers`  
**Path parameter:** `id` (required).

**Query parameters:**

| Parameter | Required | Default / valid values |
|---|---:|---|
| `exchange_ids` | no | exchange ID(s), referencing `/exchanges/list` |
| `include_exchange_logo` | no | `false` |
| `page` | no | page number |
| `order` | no | default `volume_desc`; `last_traded_at_desc`, `last_traded_at_asc`, `volume_desc`, `volume_asc` |
| `depth` | no | `false`; adds `cost_to_move_up_usd` and `cost_to_move_down_usd` |
| `dex_pair_format` | no | `contract_address` (default) or `symbol` |

**Response:** `{ "name": string, "tickers": object[] }`. Documented ticker fields:

- `base`, `target`
- `market`: `name`, `identifier`, `has_trading_incentive`, optional `logo`
- `last`, `volume`
- `converted_last`, `converted_volume` (objects containing `btc`, `eth`, `usd`)
- `trust_score` (nullable string), `bid_ask_spread_percentage`
- `timestamp`, `last_traded_at`, `last_fetch_at`
- `is_anomaly`, `is_stale`
- `trade_url`, `token_info_url`
- `coin_id`, `target_coin_id`, `coin_mcap_usd`
- optional `cost_to_move_up_usd`, `cost_to_move_down_usd`

There are **no separate `bid` or `ask` price fields documented** for these spot tickers. The documented field is `bid_ask_spread_percentage`.

Source: https://docs.coingecko.com/reference/coins-id-tickers

### 2.5 Exchanges list (ID map)

**Endpoint:** `GET /exchanges/list`

**Query parameter:** `status` (optional), `active` (default) or `inactive`.

**Response:** one unpaginated array containing `{ "id": string, "name": string }` for every supported exchange. The documentation says this list includes derivative exchange IDs too, so it is broader than a CEX-only list.

Source: https://docs.coingecko.com/reference/exchanges-list

### 2.6 Exchanges list with data

**Endpoint:** `GET /exchanges`

**Query parameters:** `per_page` (default 100, valid 1–250), `page` (default 1).

**Response:** array of exchange records containing documented fields `id`, `name`, `year_established`, `country`, `description`, `url`, `image`, `has_trading_incentive`, `trust_score`, `trust_score_rank`, and `trade_volume_24h_btc`. It returns exchanges with active trading volume on CoinGecko.

Source: https://docs.coingecko.com/reference/exchanges

### 2.7 Exchange data by ID

**Endpoint:** `GET /exchanges/{id}`  
**Path parameter:** `id` (required), from `/exchanges/list`.  
**Query parameter:** `dex_pair_format` (optional), default `contract_address`, alternative `symbol`.

**Response fields:** `name`, `year_established`, `country`, `description`, `url`, `image`, `has_trading_incentive`, **`centralized`**, `trust_score`, `trust_score_rank`, `coins`, `pairs`, `trade_volume_24h_btc`, `tickers`, and `status_updates`.

Embedded `tickers` are limited to the top 100 by volume. Use `/exchanges/{id}/tickers` for more tickers or other sorting. For derivatives exchanges such as `binance_futures`, CoinGecko directs callers to the derivatives endpoints instead.

Source: https://docs.coingecko.com/reference/exchanges-id

### 2.8 Exchange tickers by exchange ID

**Endpoint:** `GET /exchanges/{id}/tickers`  
**Path parameter:** `id` (required), from `/exchanges/list`.

**Query parameters:**

| Parameter | Required | Default / valid values |
|---|---:|---|
| `coin_ids` | no | comma-separated coin IDs |
| `include_exchange_logo` | no | `false` |
| `page` | no | page number |
| `depth` | no | `false`; adds `cost_to_move_up_usd` and `cost_to_move_down_usd` |
| `order` | no | default `volume_desc`; `market_cap_asc`, `market_cap_desc`, `last_traded_at_desc`, `last_traded_at_asc`, `volume_desc`, `volume_asc`, `base_target` |
| `dex_pair_format` | no | `contract_address` (default) or `symbol` |

**Response:** `{ "name": string, "tickers": object[] }`, with the same ticker fields documented in section 2.4. `order=base_target` is documented as the stable pagination order, sorting lexicographically by base then target symbol.

Source: https://docs.coingecko.com/reference/exchanges-id-tickers

### 2.9 Coins list (coin ID map)

**Endpoint:** `GET /coins/list`

**Query parameters:**

| Parameter | Required | Default / valid values |
|---|---:|---|
| `include_platform` | no | `false`; include platform and contract addresses |
| `status` | no | `active` (default) or `inactive`; `inactive` requires Analyst or above |

**Response:** one unpaginated array of objects with `id`, `symbol`, `name`, and optional `platforms` (platform ID → contract address).

Source: https://docs.coingecko.com/reference/coins-list

### 2.10 Simple price

**Endpoint:** `GET /simple/price`

**Query parameters:**

| Parameter | Required | Default / notes |
|---|---:|---|
| `vs_currencies` | yes in the OpenAPI contract | `usd`; comma-separated target currencies |
| `ids` | no | comma-separated IDs; maximum 515 IDs/request |
| `names` | no | comma-separated names; URL-encode spaces |
| `symbols` | no | comma-separated symbols |
| `include_tokens` | no | `top` (default) or `all`; `all` only with `symbols`, maximum 50 symbols/request |
| `include_market_cap` | no | `false` |
| `include_24hr_vol` | no | `false` |
| `include_24hr_change` | no | `false`; returns `null` if stale |
| `include_last_updated_at` | no | `false`; adds UNIX timestamp |
| `precision` | no | `full` or decimal places `0`–`18` |

When multiple lookup methods are supplied, priority is `ids` > `names` > `symbols`. The response is keyed by coin ID and contains target-currency price fields such as `usd`, optional `usd_market_cap`, `usd_24h_vol`, `usd_24h_change`, and optional `last_updated_at`.

Source: https://docs.coingecko.com/reference/simple-price

### 2.11 Account usage (useful for runtime quota checks)

**Endpoint:** `GET /key` (paid Pro API). Response fields include `plan`, `rate_limit_request_per_minute`, `monthly_call_credit`, `current_total_monthly_calls`, `current_remaining_monthly_calls`, `api_key_rate_limit_request_per_minute`, `api_key_monthly_call_credit`, and `api_key_current_total_monthly_calls`.

Source: https://docs.coingecko.com/reference/api-usage

## 3. Pagination and sorting

### 3.1 `/coins/markets`

- `page` defaults to 1; `per_page` defaults to 100 and is limited to 250.
- The changelog documents response headers `per-page` and `total`, for example `per-page: 250` and `total: 16989`. The total page count itself is **NOT DOCUMENTED** as a header; it can be calculated as `ceil(total / per_page)` when appropriate.
- Results are sorted by `order`, default `market_cap_desc`.
- Sources: https://docs.coingecko.com/reference/coins-markets and https://docs.coingecko.com/changelog

### 3.2 Ticker endpoints

- `/coins/{id}/tickers` and `/exchanges/{id}/tickers` are paginated at 100 items per page.
- Default sort is `volume_desc`. Coin tickers also support `last_traded_at_desc` and `last_traded_at_asc`; exchange tickers additionally support `market_cap_asc`, `market_cap_desc`, and `base_target`.
- For stable exchange pagination, CoinGecko specifically recommends `order=base_target`.
- A total-item count and total-page count for ticker endpoints are **NOT DOCUMENTED**.
- Source: https://docs.coingecko.com/reference/exchanges-id-tickers

### 3.3 Unpaginated lists

- `/coins/list`: full active coin list in one response; no pagination required.
- `/exchanges/list`: full supported exchange list in one response; no pagination required.
- `/coins/list/new`: latest 200 newly listed coins in one response; no pagination parameters documented.

### 3.4 Other exchange listing

- `/exchanges` uses `page` and `per_page` (1–250). A total count/total-page count is **NOT DOCUMENTED**.
- Sorting for `/exchanges` is **NOT DOCUMENTED**.
- Sources: https://docs.coingecko.com/reference/exchanges and https://docs.coingecko.com/reference/exchanges-list

## 4. Rate limits, plans, and endpoint access

### 4.1 Current documented request rates

| Plan | Calls/minute | Monthly call credits | Endpoint breadth |
|---|---:|---:|---|
| Demo (free) | 100 | 10,000 | 65+ |
| Basic | 300 | 100,000 | 70+ |
| Analyst | 500 | 500,000 | 100+ |
| Lite | 500 | 2,000,000 | 100+ |
| Pro | 1,000 | 5,000,000 base tier (8M / 10M / 15M options shown on pricing page) | 100+ |
| Pro+ | 1,500 / 2,000 / 2,500 by credit tier | 8M / 10M / 15M | 100+ |
| Enterprise | custom | custom | 105+ |

The official pricing page states Demo is 100/min and Basic is 300/min; the errors page also states Demo is 100/min. Enterprise limits are custom.

Sources:

- https://www.coingecko.com/en/api/pricing
- https://docs.coingecko.com/docs/errors-and-rate-limits
- https://docs.coingecko.com/changelog

### 4.2 Endpoint plan requirements

- **Demo available:** `/simple/price`, `/coins/list`, `/coins/markets`, `/coins/{id}`, `/coins/{id}/tickers`, `/exchanges/list`, `/exchanges`, `/exchanges/{id}`, and `/exchanges/{id}/tickers` are present in the Demo endpoint overview.
- **Basic available:** all endpoints except those marked Analyst+ or Enterprise-only. The endpoints needed by this importer, except `/coins/list/new`, are available on Basic.
- **Analyst+:** `/coins/list/new` is explicitly restricted to Analyst, Lite, Pro, Pro+, and Enterprise. `status=inactive` on `/coins/list` also requires Analyst+.
- **Enterprise-only:** none of the listed importer endpoints is marked Enterprise-only.
- Sources: https://docs.coingecko.com/demo/reference/endpoint-overview, https://docs.coingecko.com/reference/endpoint-overview, https://docs.coingecko.com/reference/coins-list-new

### 4.3 Is Pro required?

**No.** A Pro plan is not required for the core exchange/ticker discovery endpoints. Basic suffices for them; Demo can call them for development, but it does not carry commercial-use rights for a customer-facing product. If Sentry uses `/coins/list/new`, the minimum paid tier is Analyst, not necessarily Pro.

### 4.4 Rate-limit signaling

- HTTP **429 Too Many Requests** means the rate limit was exceeded.
- All requests, including 4xx and 5xx responses, count toward the per-minute rate limit.
- Failed requests do not consume monthly credits; successful HTTP 200 responses consume one credit.
- A dedicated `Retry-After` response header and standard `X-RateLimit-*` headers are **NOT DOCUMENTED** in the official REST error/rate-limit documentation. A client must not depend on them. Use HTTP 429, exponential backoff, and `/key` for account/monthly usage.
- Sources: https://docs.coingecko.com/docs/errors-and-rate-limits and https://docs.coingecko.com/reference/authentication

## 5. Error contract

### 5.1 HTTP statuses

| Status | Meaning / client action |
|---:|---|
| 400 | Invalid request or parameter; do not retry unchanged |
| 401 | Missing or invalid API key; do not retry unchanged |
| 403 | Blocked by server; do not retry unchanged |
| 408 | Request timeout; retry with backoff is reasonable |
| **429** | Rate limit exceeded; back off and reduce call frequency |
| 500 | Unexpected server error; retry with backoff |
| 503 | Service unavailable; check https://status.coingecko.com and retry with backoff |
| 1020 | CDN firewall access denied; do not retry unchanged |

Source: https://docs.coingecko.com/docs/errors-and-rate-limits

### 5.2 CoinGecko application codes

| Code | Meaning |
|---:|---|
| `10002` | Missing API key |
| `10005` | Plan restricted / endpoint unavailable on plan |
| `10010` | Invalid API key type (for example, Pro key used against Demo root) |
| `10011` | Invalid API key type (for example, Demo key used against Pro root) |
| `10014` | Invalid query parameter; `error_message` names the bad parameter |

The official error page documents the JSON field name **`error_message`**. A complete, stable top-level JSON envelope is **NOT DOCUMENTED** in the official REST reference. CoinGecko's official CLI implementation recognizes these response variants:

```json
{"status":{"error_code":N,"error_message":"..."}}
```

```json
{"error":{"status":{"error_code":N,"error_message":"..."}}}
```

```json
{"error":"some string"}
```

Therefore, a robust parser should accept `error_code`/`error_message` under either `status` or `error.status`, plus a string `error`, and always branch on the HTTP status as the primary signal.

Sources:

- https://docs.coingecko.com/docs/errors-and-rate-limits
- https://github.com/coingecko/coingecko-cli/blob/v1.1.7/internal/api/client.go

### 5.3 Distinguishing failure classes

- **Quota/rate exhaustion:** HTTP 429. CoinGecko does not document a distinct JSON field that distinguishes per-minute exhaustion from monthly-credit exhaustion. If needed, call `/key` to inspect remaining monthly credits.
- **Invalid/missing key:** HTTP 401, normally with application code `10002`, `10010`, or `10011`.
- **Plan restriction:** HTTP 403 is documented as server blocking; application code `10005` identifies plan restriction. The exact HTTP status paired with `10005` is **NOT DOCUMENTED** on the errors page.
- **Transient server failure:** HTTP 500 or 503; retry with bounded exponential backoff. HTTP 503 should be correlated with CoinGecko status.

## 6. Licensing, terms, and customer-facing use

### 6.1 Commercial rights

- A paid plan is required to use CoinGecko API data commercially, even if customers supply their own API keys. Basic is the lowest paid commercial tier; Enterprise is custom.
- Paid plans allow customer-facing display and charging for a product that incorporates the data, **provided CoinGecko attribution is shown**.
- The standard commercial license does **not** allow redistribution/syndication of the data or API, resale/renting/leasing/sublicensing API access, or display without attribution. Those require a separately agreed custom license.
- Sources:
  - https://support.coingecko.com/articles/1043089972-what-are-the-differences-between-commercial-and-custom-licenses
  - https://www.coingecko.com/en/api/pricing

### 6.2 Attribution

- API Terms require prominent, legible “Powered by CoinGecko” attribution; the Terms example specifies a legible font no smaller than size 10.
- The current Attribution Guide offers text such as “Data provided by CoinGecko”, “Price data by CoinGecko”, “Source: CoinGecko”, or “Powered by CoinGecko API”, plus optional linked CoinGecko logo.
- Even if Sentry persists only curated pair identifiers/names and no market data, legal should confirm whether the selected pair-candidate fields are treated as “Data” and whether attribution is required for the customer-facing registry.
- Sources:
  - https://www.coingecko.com/en/api_terms
  - https://brand.coingecko.com/resources/attribution-guide

### 6.3 Caching and retention

CoinGecko's licensing FAQ says paid subscribers may cache and store CoinGecko data while the paid subscription is active, subject to the API Terms; it also states that display caches must refresh at least every 24 hours and stored CoinGecko data must be deleted when API access terminates. Sentry's stricter rule—no durable CoinGecko prices, volumes, logos, or raw payloads—is compatible with and stricter than the general allowance. It does not remove attribution, no-redistribution, plan, or API-terms obligations.

Source: https://support.coingecko.com/articles/1043089972-what-are-the-differences-between-commercial-and-custom-licenses

### 6.4 Official terms and pricing

- **API Terms of Service:** https://www.coingecko.com/en/api_terms
- **Plans and pricing:** https://www.coingecko.com/en/api/pricing
- **Enterprise contact:** https://www.coingecko.com/en/api/contact

This is a technical contract, not legal advice.

## 7. Minimal importer design recommendation

For Sentry's stated purpose, the useful durable projection is only a curated pair candidate, not the raw market payload. A minimal implementation could:

1. Read the approved CEX allowlist (Sentry's own policy) rather than treating every exchange in `/exchanges/list` as approved.
2. For each approved exchange ID, call `GET /exchanges/{id}/tickers` with `order=base_target` for stable pagination.
3. Project only the candidate fields needed for review/registry curation, for example exchange identifier, base, target, and `last_traded_at`; do not persist `last`, volume, converted values, logos, trade URLs, or the raw response.
4. Treat `is_stale` and `is_anomaly` as filtering signals in memory, not durable market records.
5. Use `/coins/list` only when stable CoinGecko coin IDs are needed for base/target symbol resolution.
6. Avoid `/coins/markets` and `/simple/price` unless the importer has a demonstrated need for price/volume ranking; both conflict with the default no-durable-market-data boundary.

For the pair-level fields requested here, `/exchanges/{id}/tickers` is better than `/exchanges/{id}` because it has all tickers and explicit ordering controls, while `/exchanges/{id}` embeds only the top 100 by volume.

## 8. Best endpoint for “list all spot CEX pairs with market identifiers and last traded timestamp”

### Finding

There is **no documented single global endpoint** that returns all spot CEX pairs across all exchanges. The following are **NOT DOCUMENTED**:

- a global `/spot/tickers` or equivalent endpoint;
- a global `/markets` endpoint returning every CEX pair;
- a global response with a total pair count;
- a documented `market_type=spot` filter on `/exchanges/{id}/tickers`.

The best documented endpoint for this requirement is:

**`GET /exchanges/{id}/tickers`**, queried once per exchange ID. It returns `base`, `target`, `market.identifier`, `last_traded_at`, `is_stale`, and `is_anomaly`, with 100 tickers per page and `order=base_target` for stable pagination. `/exchanges/{id}` supplies `centralized: true/false`, which can be used to distinguish CEXs, but its embedded tickers are limited to the top 100 by volume.

### Concrete example URL

For Binance, first page, ordered by base then target:

```text
https://pro-api.coingecko.com/api/v3/exchanges/binance/tickers?order=base_target&page=1
```

With the Pro key in the recommended header:

```http
GET https://pro-api.coingecko.com/api/v3/exchanges/binance/tickers?order=base_target&page=1
x-cg-pro-api-key: YOUR_API_KEY
```

A Demo-key equivalent is:

```text
https://api.coingecko.com/api/v3/exchanges/binance/tickers?order=base_target&page=1
```

with header `x-cg-demo-api-key: YOUR_API_KEY`.

The exchange ID is taken from `/exchanges/list`; it is not a raw exchange-specific market identifier from another venue's API. The `market.identifier` inside a ticker is the CoinGecko exchange identifier (for example, `binance`).

Sources: https://docs.coingecko.com/reference/exchanges-id-tickers and https://docs.coingecko.com/reference/exchanges-list

## 9. Verified source index

1. Authentication, Pro API — https://docs.coingecko.com/reference/authentication
2. Authentication, Demo API — https://docs.coingecko.com/demo/reference/authentication
3. Errors and rate limits — https://docs.coingecko.com/docs/errors-and-rate-limits
4. Pro endpoint overview — https://docs.coingecko.com/reference/endpoint-overview
5. Demo endpoint overview — https://docs.coingecko.com/demo/reference/endpoint-overview
6. Recently added coins — https://docs.coingecko.com/reference/coins-list-new
7. Coins list with market data — https://docs.coingecko.com/reference/coins-markets
8. Coin data by ID — https://docs.coingecko.com/reference/coins-id
9. Coin tickers by ID — https://docs.coingecko.com/reference/coins-id-tickers
10. Exchange data by ID — https://docs.coingecko.com/reference/exchanges-id
11. Exchange tickers by ID — https://docs.coingecko.com/reference/exchanges-id-tickers
12. Exchanges ID map — https://docs.coingecko.com/reference/exchanges-list
13. Exchanges list with data — https://docs.coingecko.com/reference/exchanges
14. Coins ID map — https://docs.coingecko.com/reference/coins-list
15. Simple price — https://docs.coingecko.com/reference/simple-price
16. API usage — https://docs.coingecko.com/reference/api-usage
17. Plans and pricing — https://www.coingecko.com/en/api/pricing
18. API Terms of Service — https://www.coingecko.com/en/api_terms
19. Commercial versus custom licensing — https://support.coingecko.com/articles/1043089972-what-are-the-differences-between-commercial-and-custom-licenses
20. Attribution Guide — https://brand.coingecko.com/resources/attribution-guide
21. Changelog — https://docs.coingecko.com/changelog
22. Key setup and dashboard — https://docs.coingecko.com/docs/setting-up-your-api-key
23. Data delivery methods — https://docs.coingecko.com/docs/data-delivery-methods
24. Official CLI error-envelope handling — https://github.com/coingecko/coingecko-cli/blob/v1.1.7/internal/api/client.go
