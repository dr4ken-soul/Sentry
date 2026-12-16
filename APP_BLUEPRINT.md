# Sentry — Application Blueprint

## 1. Project record and approved decisions

- **Product:** Sentry
- **Purpose:** Source-backed advisory review gate for proposed trades from AI trading agents.
- **Platform:** Responsive web application plus authenticated server-side HTTP evaluation endpoint.
- **State:** Gate decisions and the follow-up profile choices are recorded below; unresolved choices are listed in `FRONTEND_SPEC.md` §12. This blueprint describes architecture and contracts for review; an implementation now exists in this repository and is deployed on Vercel. Confirmed 2026-12-15: the Centaur partner account and its data-display terms are confirmed, so the condition in this section is satisfied and live evidence is enabled. Production credentials and external partner permissions remain gated; the operator's own Supabase Postgres database is connected and its schema is applied at boot. User-provided public repository: [dr4ken-soul/Sentry](https://github.com/dr4ken-soul/Sentry).
- **No execution/custody:** Sentry does not place orders, hold funds or guarantee safety, accuracy or profit. The calling agent/operator decides whether to honor a response.

| Gate | Recorded decision |
|---|---|
| 0 | Sentry; Decision Rail; responsive web + HTTP integration; paper/sample path and advisory agent gate; evidence-first; dials 7/3/6 for variance/motion/density. |
| 1 | Agent builders/operators; assess a proposed trade before the agent decides; workbench and API; ALLOW/HOLD/BLOCK with check outcomes, Centaur evidence and freshness; stale/missing behavior configurable per policy (new-policy default HOLD); public no-login demo; individual accounts for integrations and durable persistence. |
| 2 | Full key workflows on mobile; Gate Rail; public browser demo; authenticated agent endpoint; no native app. |
| 3 | Landing first; Check, Runs, Policies, Sources, Integrate; session-only anonymous results; account onboarding for saved work or agent connection; saved runs/policies retained until user deletes them; explicit rules decide, AI explains cited evidence; approved heading/copy. |
| 4 | Immediate Check evaluation, preserve input on retry, AI failure does not hide result; per-policy max evidence age and missing/stale fallback; agent onboarding, credential issue/revoke, example request and non-executing test. |
| 5 | Gate Sequence with real interactive decision branch; Decision Bench; Run Ledger; Evidence Ledger; guided first policy then Rule Sheet; Protocol Bench; reference footer and closing CTA. |
| 6 | Clearance light; sans + tabular mono; semantic status colors; restrained event-driven motion; reduced motion; Gate Trace after completed assessment. |
| 7 | Landing-only static atmospheric image with technical SVG linework; user-supplied, already-reframed image [`assets/hero-image.jpg`](https://github.com/dr4ken-soul/Sentry/blob/main/assets/hero-image.jpg) in the Sentry repository; use it as-is; hybrid real UI + coded diagram. Use the user-supplied [symbol logo](https://github.com/dr4ken-soul/Sentry/blob/main/assets/sentry-logo.png) and [favicon](https://github.com/dr4ken-soul/Sentry/blob/main/assets/sentry-favicon.png) from [`assets/`](https://github.com/dr4ken-soul/Sentry/tree/main/assets); display only the symbol with no wordmark anywhere in the site. |
| 8 | React Router framework mode. The shipped runtime is Vercel React Router (Node serverless) with Supabase Postgres for durable persistence; the Cloudflare Workers/D1 boundaries are retained and remain D1-compatible. Privy with Google and email authentication enabled in production; Better Auth remains the fallback server-session boundary; CoinGecko Basic selected for pair-candidate discovery after use/license confirmation; optional server-side Gemini; Centaur integration gated by permission and terms. |

## 2. System boundary

```text
Browser (React Router application)
  ├─ public landing / sample assessment / product surfaces
  ├─ authenticated account surfaces for saved history, policies and agent credentials
  └─ same-origin requests; never holds Centaur, Better Auth or Google client secrets
               │ HTTPS
               ▼
Cloudflare Worker server routes
  ├─ Privy Google/email authentication + Better Auth fallback session flows
  ├─ public sample evaluation route (rate-limited; synthetic fixtures are explicitly sample-only)
  ├─ authenticated agent evaluation API (per-agent credential)
  ├─ policy and run persistence in D1 (owner-authorized)
  ├─ server-only CoinGecko Basic pair-candidate importer (selected; license-gated; no quote authority)
  ├─ server-only Centaur adapter (permission-gated, minimum scopes)
  └─ optional explanation adapter (disabled unless approved; not verdict authority)
               │
               ├── D1: Sentry-native account/policy/run metadata and approved pair registry
               ├── CoinGecko Basic API: pair candidates only after plan/use confirmation
               ├── Centaur Partner API: source data only after access/terms approval
               └── Optional paid-tier AI provider: explanatory text only
```

Sentry owns input validation, policy evaluation, verdict generation, provenance/freshness status, UI, Sentry-native records and API responses. CoinGecko supplies pair candidates only; a Sentry maintainer approves canonical registry entries. CoinGecko prices/volume are not verdict inputs. Centaur is authoritative only for its own source data. Privy manages the Google/email authentication protocol; Better Auth remains the fallback session boundary. The verified public deployment uses Vercel React Router with managed Postgres (see §5.3b); the Cloudflare/D1 boundaries are preserved for a Workers deployment. AI output is non-authoritative and never changes policy outcome.

## 3. Route and navigation architecture

User-facing five destinations: Check, Runs, Policies, Sources, Integrate. Landing is the root entry, followed by public `Check` action.

| Route concept | Access | Data behavior |
|---|---|---|
| `/` | Public | Landing copy, interactive Gate Sequence and sample CTA. No claim of live data until a real run succeeds. |
| `/check` | Public sample workflow; login only to save work | Session-only anonymous input/result; authenticated user may select saved policy and save run. |
| `/runs` | Public explanation and current-session results; account for server history | Owner-scoped history and deletion. No cross-account access. |
| `/policies` | Public explanation/guided preview; account required to save | Owner-scoped CRUD, no fabricated defaults. |
| `/sources` | Public surface; source records depend on permitted Centaur access | On-demand source details; attribution/link if allowed; no durable source text. |
| `/integrate` | Public documentation; account required for credential operations | Authenticated agent setup and credential management; secrets never in URL. |
| `/auth/privy` and `/auth/*` | Auth provider flow | Privy access-token exchange plus Better Auth fallback routes; strict state and safe same-origin return. |

- Desktop Gate Rail presents all five destinations; Integrate may be visually secondary but remains a named reachable destination.
- Mobile transforms the same destinations into a compact horizontal section strip. No destination is hidden behind a command palette or hover.
- Use router links for destinations; use dialog/drawer only for local sub-tasks. Browser back/forward, direct links and refresh follow normal web behavior.
- Authenticate every owner-scoped server operation. UI route guards are usability only, never security boundary.

## 4. Main flows and API operations

### 4.1 Public sample assessment

1. Build both modes together: Landing CTA opens `/check` in clearly labeled `SAMPLE DATA` mode, and the public demo exposes a distinct `LIVE CENTAUR` choice. Implement the server-side live adapter and mode/UI states now using documented contracts and mocked tests; while partner access and data-display rights are unconfirmed, keep real API requests disabled and show the true unavailable state.
2. User may edit supported input fields; both modes use the selected FIX Latest `NewOrderSingle` / FIX JSON v1 crypto-spot profile described in §5.2.
3. `Run check` posts to the chosen evaluation path and never executes a trade. In sample mode, the deterministic evaluator processes explicit synthetic fixtures; it does not return a canned verdict. In live mode, use only actual permitted Centaur data; until permission exists, report the true unavailable status and configured fallback.
4. The server validates request and policy; in live mode it fetches and fully paginates permitted Centaur context. No fixture may enter the live-data path.
5. UI displays ALLOW/HOLD/BLOCK, check-level outcomes, freshness, fallback and permitted source references, with `SAMPLE DATA` or `LIVE CENTAUR` labeling.
6. Anonymous result exists only for current session. Saving or integrating offers account onboarding at that point, not before.

### 4.2 Account-owned run/policy

- Privy authenticates individual accounts using Google or email. V1 has no organizations, teams or workspace roles; self-service access is for any successfully authenticated individual. Session target: seven-day session window refreshed while active, secure HTTP-only cookie and server-side invalidation on logout. Agent ownership remains owner-scoped.
- User creates a policy using guided creation; no checks are pre-enabled or silently seeded. The supported configurable v1 catalog is: allowed crypto-spot pairs; allowed side/order type; maximum base quantity (plus quote-notional cap for limit orders only, when directly calculable); required Centaur evidence presence/freshness with the per-policy missing/stale fallback. Do not seed invented rules.
- User sets maximum allowed evidence age and an action for missing/over-age required evidence. Allowed actions are `ALLOW`, `HOLD`, and `BLOCK`; new policies default to `HOLD`.
- Run request uses selected policy version. Response records which version and fallback were applied.
- Runs and policies remain on server until the owner deletes them. On confirmed deletion, remove active-store records and linked dependent records immediately; encrypted backups expire within 30 days. Verify Cloudflare's actual backup/restore behavior, legal holds and disclosure before implementation/production.

### 4.3 External-agent integration

- User completes account onboarding, names an agent, issues a per-agent credential, sees the secret once, copies an example request, and runs a non-executing test.
- Agent calls the authenticated server endpoint. Sentry validates credential, permissions, schema and replay/idempotency policy, then returns an advisory result.
- User can revoke a credential. Revocation invalidates further requests; exact cache/propagation bound must be agreed and tested.
- No endpoint accepts an order-placement instruction or executes a trade. Complete privacy and external-terms review before production; Centaur data/source content must never enter a prohibited training/evaluation/benchmarking workflow.
- AI can summarize cited evidence and conflicts only; it cannot create/change verdict, check outcome, freshness, fallback or evidence links.
- If AI errors, times out or is disabled, return the deterministic result with `explanation.status = unavailable|not_requested`; do not fail the assessment.

## 5. Data and contracts

The request/response structures below are a conceptual contract for implementation planning. The user selected FIX Latest `NewOrderSingle` using FIX JSON Encoding v1 on 2026-12-11 and approved the crypto-spot field, enum and normalization profile below on 2026-12-11. Never accept arbitrary unvalidated JSON as a permanent contract.

### 5.1 Evaluation request (conceptual envelope)

The proposed-trade object should conform to the selected schema. Sentry's wrapper adds policy and request context without changing the trade object:

```json
{
  "schema": "selected schema identifier and version",
  "intent": "validated object in the selected schema",
  "policyId": "required for account-owned checks; sample policy selection is explicit",
  "mode": "sample | account | agent",
  "requestId": "caller-generated or server-issued idempotency key"
}
```

Rules: mode cannot authorize trading; account/agent modes require valid identity/credential; policy ownership is verified server-side; sample inputs/results must be labeled; validation, request size and field bounds follow the selected schema. Sentry evaluates the object only and never forwards it to a venue or execution system. An authenticated agent credential maps to a specific owner and allowed policy/permissions.

### 5.2 Proposed-trade schema research and choice

Research performed 2026-12-11. The best-fit existing candidate depends on whether Sentry should accept venue-neutral institutional order semantics or a crypto-library convention. A schema match does not authorize order execution.

| Candidate | What it is | Fit for Sentry | Limitations / risk |
|---|---|---|---|
| **FIX Latest `NewOrderSingle` + FIX JSON Encoding v1** | FIX Trading Community application message for a new order, with a JSON encoding intended for web applications/APIs. Core fields include client order ID, instrument, side, quantity, order type; price/stop price and time-in-force are conditional/optional. FIX Latest is the maintained evolving application version. | Best venue-neutral, industry-standard candidate if Sentry should review conventional order intents across asset classes. It has mature field semantics and a current machine-readable message definition. | The message is explicitly an order request for execution to a counterparty. Sentry must treat it as inert review input, never forward it. FIX JSON package is labeled JSON RC1 and was last updated 2026-09-11; verify release stability and supported profile before implementation. Message/header requirements and crypto-specific instrument semantics need careful profiling. |
| **CCXT unified `createOrder` parameter shape** | Library-level crypto abstraction with common fields `symbol`, `type`, `side`, `amount`, optional `price`, and exchange-specific `params`. | Familiar to crypto agent builders; can represent common market/limit intents and several exchanges. | It is a library API convention, not an independently versioned wire-standard. `params` vary by exchange and contract/spot quantity units differ. Using it directly couples Sentry to a package abstraction; validate decimal precision carefully. |
| **Venue-native REST request, e.g. Coinbase Advanced Trade or Binance Spot** | Concrete JSON shape for a venue endpoint, generally `product/symbol`, `side`, order configuration/type, amount/quantity and price/time-in-force. | Lowest ambiguity if the first Sentry integration intentionally targets exactly one venue/product. Coinbase also has a separate preview endpoint; Binance describes order-creation requirements by order type. | Venue-specific and execution-facing. Direct API requests can place orders; Sentry must never call these endpoints. Locks the agent interface to a venue and its changing product semantics. |
| **EVM intent standards such as ERC-7683** | On-chain/cross-chain order and solver/settlement model. | Relevant only if Sentry must inspect that specific cross-chain executable-intent lifecycle. | Not a general JSON HTTP trade-intent schema. It introduces solver fulfillment/settlement semantics beyond the approved Sentry advisory boundary. |
| **Sentry-owned JSON Schema/OpenAPI request** | A versioned schema authored for Sentry and described using a web API schema format. | Most control over a small advisory-only profile and cleanly avoids venue-specific execution fields. | This is not an existing trading schema, so it does not meet the user's preference unless no existing candidate fits. |

**User selection (2026-12-11):** FIX Latest `NewOrderSingle` encoded with FIX JSON v1. Use a deliberately minimal supported profile of standard fields and mark the payload as **assessment input only**. Do not implement the FIX session protocol or transmit this message to a counterparty. The user selected it after being told that FIX JSON v1 is listed as JSON RC1 and that `NewOrderSingle` semantics are execution-facing; recheck the current encoding package/version at implementation time. CCXT and venue-specific schemas remain researched alternatives, not selected dependencies.

**Research sources:** [FIX JSON Encoding v1](https://fixtrading.org/packages/encoding-fix-using-json/) (page states browser-friendly FIX message representation, last updated 2026-09-11, listed under JSON RC1); [FIX Latest NewOrderSingle message](https://orchimate.org/fixtrading/fix-latest/messages/NewOrderSingle?ref=fiximate) (execution-facing message and field definitions); [FIX supported versions](https://fixtrading.org/supported-versions-of-the-fix-protocol/); [CCXT manual](https://docs.ccxt.com/docs/manual); [Coinbase Create Order](https://docs.cdp.coinbase.com/api-reference/advanced-trade-api/rest-api/orders/create-order); [Binance Spot Trade endpoint](https://developers.binance.com/en/docs/catalog/core-trading-spot-trading/api/rest-api/trade); [ERC-7683](https://eips.ethereum.org/EIPS/eip-7683). Pages reviewed for schema comparison on 2026-12-11; this is targeted discovery, not a complete implementation audit.

**Approved v1 assessment profile (2026-12-11):**

- **Scope:** crypto spot only. Canonical `BASE/QUOTE` identifier (e.g. `BTC/USD`); not venue-qualified product IDs.
- **Normalization:** trim surrounding whitespace; uppercase asset codes; require exactly one `/`; keep USD, USDT and USDC distinct; do not infer aliases such as XBT→BTC; accept only pairs present in the maintained Sentry-approved pair registry. The registry is Sentry-owned. Primary candidate source is CoinGecko Basic under the integration and license gates in this section; imports refresh daily and the Sentry maintainer reviews each new pair. No pair is auto-approved.
- **Required FIX NewOrderSingle order fields:** `ClOrdID`, `Symbol`, `Side`, `TransactTime`, `OrderQty`, `OrdType`, and the FIX JSON v1 StandardHeader requirements (`MsgType=D`). Use the FIX JSON Encoding v1 message/header representation; no FIX session protocol.
- **Supported order fields/enums:** `Side` = Buy (FIX value `1`) or Sell (`2`); `OrdType` = Market (`1`) or Limit (`2`); `OrderQty` is a positive exact decimal in base-asset units; `Price` is a positive exact decimal required only for Limit and is quote units per one base unit; `TimeInForce` is required and limited to Day (`0`), Good Till Cancel (`1`), Immediate or Cancel (`3`), or Fill or Kill (`4`). No GTD, `ExpireDate` or `ExpireTime` in v1. Reject unsupported order fields rather than silently ignoring them. These standard TIF choices do not claim compatibility with any particular venue.
- **Boundary:** This is an inert proposal for Sentry assessment only. Do not forward it to a venue, execute it or treat field validity as trading authorization. The HTTP envelope carries the schema identifier/version and Sentry policy/request context. Recheck FIX JSON v1 package status and exact encoding details before implementation; it was listed as JSON RC1 in the research reviewed.

**Final v1 policy catalog: stable IDs, units, and deterministic order (decision 2026-12-11):** These IDs are Sentry-owned, versioned identifiers, not FIX tags. The catalog is configurable; no rule is pre-enabled and no numeric threshold is preset. IDs remain stable across UI labels and API serialization; semantic changes require a new rule version or ID, never silent reinterpretation.

| Evaluation order | Stable rule ID | Setting / input | Unit and comparison | Applies to |
|---:|---|---|---|---|
| 1 | `PAIR_ALLOWLIST` | Owner-approved canonical pair set | `Symbol` as `BASE/QUOTE`; exact registry match after approved trim/uppercase normalization | Every proposed trade; enabled rule fails if the pair is absent |
| 2 | `SIDE_ALLOWLIST` | Allowed sides | FIX `Side` enum values `1` (Buy) and/or `2` (Sell) | Every proposed trade |
| 3 | `ORDER_TYPE_ALLOWLIST` | Allowed order types | FIX `OrdType` enum values `1` (Market) and/or `2` (Limit) | Every proposed trade |
| 4 | `MAX_BASE_QTY` | User-entered maximum quantity | Positive exact decimal in the base asset units named by `Symbol`; compare `OrderQty ≤ configured maximum` | Every proposed trade; no conversion across assets |
| 5 | `MAX_LIMIT_NOTIONAL` | Optional user-entered cap | Quote-currency units from `OrderQty × Price`; compare exact decimal product `≤ cap`; preserve quote code (USD, USDT, USDC are distinct) | Limit orders only. For Market orders return `not_applicable`; do not estimate from external prices or fabricate a quote value. Enable only when the order's own quantity and limit price are valid and directly calculable. |
| 6 | `CENTAUR_EVIDENCE_REQUIRED` | Whether permitted Centaur evidence is required; missing-evidence action | Evidence state `present / missing / unavailable / denied / partial`; action `ALLOW / HOLD / BLOCK` | Only if explicitly enabled. Missing/unavailable/denied/insufficiently complete evidence is unresolved and uses the configured evidence fallback. |
| 7 | `CENTAUR_EVIDENCE_MAX_AGE` | Maximum evidence age plus stale-evidence action | Integer seconds (`maxAgeSeconds`, positive); `ageSeconds = floor((evaluationTimeUTC - observedAtUTC)/1 second)`. Fresh iff `ageSeconds ≤ maxAgeSeconds`; stale iff greater. Missing/invalid timestamps are unknown, not fresh. | Only if explicitly enabled and evidence has an observation timestamp. Stale/unknown age uses the configured evidence fallback. |

The evidence rules share the user's per-policy missing/stale fallback setting; the response identifies the exact trigger and applied action. Evidence policy cannot be evaluated as pass when the relevant source is blocked/unavailable. For deterministic results, capture one server evaluation timestamp and use it for all age calculations in that run. Use decimal arithmetic (no binary floating-point) for quantity/notional comparisons; reject invalid precision/range at schema validation rather than rounding silently. All enabled applicable checks are evaluated and returned in the order above; validation errors stop before verdict aggregation. `BLOCK` outranks `HOLD`, which outranks `ALLOW` under the approved aggregation logic below. A configured `ALLOW` evidence fallback is explicit policy, not proof that evidence was present.

**Rule catalog proposal is now settled for the planning documents.** Exact user-configured values remain intentionally unset until a policy owner creates a policy; this is not an unresolved product choice.

**Pair-catalog provider decision (research checked 2026-12-11): use CoinGecko Basic as Sentry's primary multi-venue pair-candidate feed; do not use its free Demo tier for a public/commercial Sentry deployment.** After comparing alternatives, CoinGecko remains the best fit for the required broad CEX ticker discovery and filtering: its official `/coins/{id}/tickers` returns CEX and DEX tickers, market identifiers, base/target symbols, timestamps and stale/anomaly flags, and supports exchange filtering and pagination. The approved Sentry pair identity remains canonical `BASE/QUOTE`; CoinGecko IDs and venue IDs are provenance, not Sentry symbols or a verdict authority.

The selected plan is **CoinGecko Basic: USD $35/month monthly, or $29/month when billed annually ($348/year)**, with 100,000 monthly call credits and 300 requests/minute on the current published pricing page; paid-plan overage is listed at $0.0005 per extra call, so v1 must disable overage billing or hard-stop the importer at its budget. Basic is marked “Commercial” in the plan comparison but is also marketed for personal-use cases; Sentry's operator/customer-facing use must be confirmed with CoinGecko in writing before enabling it. Sentry must show prominent “Data provided by CoinGecko” attribution with a hyperlink. It does not grant a right to resell or expose the CoinGecko API/raw feed as a standalone service. The Demo tier is free but is not the selected production plan. The terms make permitted use plan-dependent, advise refreshing cached data at least every 24 hours, and restrict duplication/storage/derivation except as licensed. Before storing Sentry's normalized pair candidates/provenance as a persistent registry or publicly displaying source-derived data, obtain written confirmation that this exact integrated registry use fits the selected Basic license; if it needs a custom data license, use CoinGecko Enterprise terms instead. This is a specific permission gate, not a reason to defer the provider decision.

**Prepared scope question for CoinGecko API support** ([contact](https://www.coingecko.com/en/api/contact)): “Sentry is a customer-facing crypto-spot advisory application for AI-agent builders/operators. We plan to use CoinGecko Basic `/coins/{id}/tickers` only to identify candidate active CEX spot pairs, with mandatory attribution; we will not use CoinGecko prices/volume in the verdict, expose an API proxy, or redistribute raw market data. A Sentry maintainer manually reviews each candidate; the approved output is only canonical `BASE/QUOTE`, provider/exchange identifiers, observation/review timestamps and a registry version, retained as our curated allowlist. May this use—including persistence of those normalized pair identifiers/provenance and the stated refresh/temporary-cache behavior—be covered by the Basic commercial license, or does it require Enterprise/custom terms? Please confirm whether Sentry's operator and agent-builder/operator end users are eligible, the permitted retention period, attribution wording, monthly overage controls and applicable plan price.” Do not enable the live importer until the response resolves these specific points.

**Alternative decision, not an open search:** CoinMarketCap is a technically credible alternative but not better for Sentry's intended use. Its `/v1/exchange/market-pairs/latest` supports `category=spot`, exchange IDs/slugs and pagination, but current docs mark Basic/Builder/Startup unavailable for that endpoint (Growth begins at $299/month), and its standard commercial terms restrict end users to personal, non-commercial use—poor fit for Sentry's agent-builder/operator audience without a custom Enterprise license. CoinPaprika's `/coins/{coin_id}/markets` is a practical markets endpoint and covers 350+ exchanges/12,000+ assets by its documentation, but Free is personal use, paid self-serve tiers ($99 Starter and up) are internal commercial use, and customer display/redistribution requires custom Enterprise licensing. CCData/CryptoCompare's API license is internal-use by default and prohibits display/customer products absent written permission; current pricing is sales-quoted. DEX Screener offers a free, keyless commercial API for DEX pairs, but it is not a CEX catalogue and its terms prohibit building a product whose primary purpose competes with DEX Screener. Official exchange catalogues are venue-only and their commercial terms are not a safer broad-market substitute. So the provider choice is CoinGecko Basic, not “no feed”; the sample-mode demo simply does not call the feed.

**Pair-feed alternative comparison (current public documentation/pricing reviewed 2026-12-11; confirm before contracting):**

| Provider | Coverage and integration path | Price/access | Commercial fit for Sentry | Decision |
|---|---|---|---|---|
| **CoinGecko** | Broad CEX/DEX ticker catalogue; `/coins/list` for IDs, then `/coins/{id}/tickers` (100 rows/page; `exchange_ids` filter; includes `base`, `target`, market ID, timestamps, `is_stale` and `is_anomaly`). | Selected: Basic at $35/month or $29/month billed annually; 100k calls/month, 300 req/min; published $0.0005/call overage. API key via `x-cg-pro-api-key`. | Plan table marks commercial use, while Basic is marketed for personal-use cases; Sentry B2B/customer-facing fit and persistent normalized registry must be confirmed. Attribution required; no standalone raw-feed redistribution. | **Selected primary, terms gated.** Best fit-to-effort and materially lower entry price than alternatives that expose exchange-wide pairs. |
| CoinMarketCap | Broad exchange coverage by vendor claim; `/v1/exchange/market-pairs/latest` per exchange, `category=spot`, `start`/`limit` pagination up to 5,000. | Growth starts $299/month; current endpoint docs exclude Basic/Builder/Startup from market-pairs endpoint. Basic market data plan has 15k credits/month and 50 req/min but is not sufficient for this endpoint. | Standard commercial license limits end users to personal, non-commercial purposes; Sentry's agent-builder/operator audience may need Enterprise custom rights. | Rejected as default: higher price and custom-terms need. |
| CoinPaprika | Vendor docs report 350+ exchanges/12,000+ assets; `/coins/{coin_id}/markets` returns pair, exchange, category, IDs and `last_updated`. | Free 20k calls/month personal; Starter $99/month internal commercial; higher self-serve tiers up to $1,499; Enterprise custom. | Only Enterprise grants negotiated redistribution/customer display rights. | Viable licensed fallback only if its Enterprise quote/coverage fits; not selected. |
| CCData (formerly CryptoCompare) | Broad normalized multi-exchange data; endpoint/API access requires key; product/pricing currently sales-led. | No current public commercial price verified; free-access status is changing/retired per reviewed current sources. | API license defaults to internal use; display/customer product requires express written permission. | Not selected: quote and display rights less predictable. |
| DEX Screener | DEX-only pair search and token-pair endpoints; no CEX pair catalogue or OHLCV history endpoint in reviewed API surface. | Free/keyless API; documented per-endpoint rate limits (pair/token endpoints 300/min). | Commercial use allowed subject to terms, but cannot primarily compete with DEX Screener or resell its API. | Not a full replacement for Sentry's spot-pair registry. |
| Binance/Coinbase/Kraken public catalogues | Each covers only its own venue; useful for venue-specific listing/status. | Public reads are technically keyless (Binance market-data-only, Coinbase public products, Kraken AssetPairs); no subscription price identified in reviewed docs. | Public access does not equal public/commercial display permission; Coinbase/Kraken constraints are explicit, Binance current scope needs written confirmation. | Do not use as the broad primary feed; optional later corroboration only with permission. |

The `CoinGecko Basic` plan's 100k credits are not a promise that scanning every asset is affordable. Scope each daily candidate refresh to the maintained asset/exchange universe; budget requests as `asset IDs × ticker pages × refreshes`, measure actual credit consumption, and alert before quota limits. Never scrape provider webpages as an API substitute. “No key” or “free” means only technical access/price, not a data-use license.

**Selected CoinGecko integration contract (planning decision):**

- **Purpose:** pair-candidate discovery and source provenance only. CoinGecko prices/volume are not used in Sentry verdicts or size rules; the proposed FIX `Price` is the sole input to the optional directly calculable limit-notional rule. A pair found in a feed never becomes an approved pair automatically.
- **Lookup flow:** curator resolves the asset to an explicit CoinGecko ID using `/coins/list` (symbols are not unique), then gets the current CEX exchange-ID catalogue from `/exchanges/list`. Request `GET https://pro-api.coingecko.com/api/v3/coins/{id}/tickers?page={n}&order=volume_desc` with `x-cg-pro-api-key`; optionally use `exchange_ids={oneCexId}` to narrow a review. Promote only rows whose `market.identifier` maps to an active CEX ID and whose market is spot; exclude DEX pools and any market type that cannot be verified as spot. DEX pair symbols can collide across chains, and the approved `BASE/QUOTE` schema has no contract/chain-qualified identity.
- **Pagination/data quality:** each response page contains up to 100 tickers; read all pages required for the chosen asset/exchange scope. Record provider timestamp, `last_traded_at`, `last_fetch_at`, `is_stale`, `is_anomaly`, provider exchange identifier and returned base/target IDs. Stale/anomalous rows are not promoted as candidates. If a page/request fails, mark that refresh incomplete and keep the last complete curated registry; never replace it with a partial/empty result.
- **Candidate import:** refresh only the curator-maintained asset/exchange universe on a schedule no longer than 20 hours, leaving room for delayed runs while meeting the terms' at-least-every-24-hour cache-refresh guidance. Store a short-lived import batch and create a review queue; delete/expire temporary provider rows within 24 hours. The reviewer approves/rejects each new canonical pair; only approved pair, source name/ID/link where allowed, observation time, review decision and reviewer audit metadata enter Sentry's own registry. Do not retain price, volume, order-book depth, logos, raw response bodies or other provider payload as a permanent dataset. Confirm in writing that normalized registry fields and long-term retention fit the selected license before enabling persistent imports. If a refresh fails, mark it incomplete, expire stale temporary rows, and keep the last complete approved registry unchanged.
- **Budget:** use Basic's 100,000 monthly call credits and 300 req/min; one successful API request is generally one credit. Track actual credits from provider response/status and the Developer Portal, calculate expected cost before broad scans, and alert at 70%/90% of the monthly allowance. At 100 assets, one page each, a refresh every 20 hours is roughly 3,600 request credits/month; extra ticker pages add proportionally. This is an illustrative budget, not a cap guarantee. Do not crawl all assets/exchanges by default.
- **Secrets/retries:** key is created in CoinGecko API settings only after use/terms are approved; store in a server-side Cloudflare secret, use header auth, never browser/URL/log. Use bounded concurrency below plan rate limit, exponential backoff for `429`/transient `5xx`, and surface quota/permission failure to the operator. No retries may silently fall back to synthetic or live evidence.
- **User-facing display:** show “Pair source: CoinGecko” attribution with a clickable link wherever CoinGecko-derived source data is presented. In the registry review surface, label candidates as external suggestions and show venue + source time. Keep the provider feed separate from Centaur evidence and sample fixtures.

**Hackathon vs production:** the hackathon `SAMPLE DATA` path remains isolated and does not call CoinGecko; use a small Sentry-authored synthetic pair fixture only. This is a latency/approval boundary, not a decision to omit the live pair feed from the product plan. Before public live use, confirm the Basic commercial license covers this Sentry product and the persistent normalized registry; if not, request a CoinGecko Enterprise/custom agreement. No other provider is selected as an automatic fallback.

**Primary sources checked 2026-12-11:** [CoinGecko tickers endpoint](https://docs.coingecko.com/reference/coins-id-tickers), [CoinGecko coin list](https://docs.coingecko.com/reference/coins-list), [exchange list](https://docs.coingecko.com/reference/exchanges-list), [pricing](https://www.coingecko.com/en/api/pricing), and [API Terms](https://www.coingecko.com/en/api_terms); [CoinMarketCap exchange market pairs](https://coinmarketcap.com/api/documentation/pro-api-reference/exchange/#market-pairs-latest-2), [pricing](https://coinmarketcap.com/api/pricing/), [commercial terms](https://coinmarketcap.com/legal/pro-api-terms-commercial/); [CoinPaprika markets endpoint](https://docs.coinpaprika.com/api-reference/coins/get-markets-by-coin-id), [plans](https://coinpaprika.com/api/pricing), and [Enterprise](https://coinpaprika.com/api/enterprise); [CCData/CryptoCompare API license](https://www.cryptocompare.com/api-licence-agreement); [DEX Screener API terms](https://docs.dexscreener.com/api/api-terms-and-conditions); [Binance market-data-only docs](https://developers.binance.com/docs/binance-spot-api-docs/faqs/market_data_only), [Coinbase Market Data Terms](https://www.coinbase.com/legal/market_data), [Kraken commercial-use guidance](https://docs-legacy.kraken.com/api/docs/guides/global-intro/). These are targeted source checks, not legal advice.

### 5.2a Centaur Partner API feed contract (verified 2026-12-14)

Sentry consumes Centaur as an evidence source. The contract below was verified against the official documentation (`https://docs.centaur.io`, index at `https://partners.centaur.io/docs/llms.txt`) and is implemented in `app/lib/centaur-client.ts` and `app/lib/centaur.ts`. The full research record is kept in `.research/centaur-contract.md`.

**There is no documented `/v1/evidence` endpoint.** The evidence surface is the curated feed, trade events, source messages and positions.

| Item | Contract |
|---|---|
| Base URL | `https://api.centaur.io/v2` (v1 remains available; `partners.centaur.io/api/v2` is the legacy host) |
| OpenAPI / Swagger | `https://api.centaur.io/v2/openapi.json`, `https://api.centaur.io/v2/docs` |
| Authentication | `x-api-key: ***>` request header. There is **no** `Authorization: Bearer` scheme. Keys are created at `https://app.centaur.io/settings/api-keys` |
| Scopes | `feed.read`, `events.read`, `views.read`, `messages.read`, `summaries.read`, `positions.read`, `directory.read`, `stats.read`, `theses.read`, `webhooks.manage` |
| Success envelope | `{ "success": true, "data": { "results": [...], "meta": { "hasMore", "nextCursor", "serverTime", ... } }, "requestId": "..." }` |
| Error envelope | `{ "success": false, "error": { "code", "message" }, "requestId": "..." }` |
| Pagination | Forward-only cursor pagination. Advance with `data.meta.nextCursor` while `data.meta.hasMore`. No page numbers, no offset |
| Page limits | 200 rows generally; 100 source-message groups for the partner feed |
| Rate allowance | 1000 requests per API key per rolling one-hour window; exhaustion is HTTP `429` with code `RATE_LIMITED` |
| Approved pair registry | A live assessment requires the maintained **Sentry-approved pair registry** in `app/lib/approved-pair-registry.ts`, which holds the curated pairs, the registry version and the review timestamp. `SENTRY_PAIR_REGISTRY_VERSION`, `SENTRY_PAIR_REGISTRY_REVIEWED_AT` and `SENTRY_PAIR_REGISTRY_REVIEW_STATUS` override that provenance; a status other than `approved` makes it unavailable. | Live, account and agent evaluation FAIL CLOSED (503) when the approved registry is unavailable or unapproved; only the sample endpoint may pass sample-registry context. A live result must never be labelled with the sample fixture |
| Independent explanation path | `POST /api/explain` returns ONLY `{ status: "available" \| "unavailable" \| "not_requested", text?: string }`. It never returns a verdict and never re-runs the deterministic evaluation, so an AI failure cannot alter the verdict. With no `AI_PROVIDER`/`AI_API_KEY` configured it returns `not_requested` |
| Save run | An assessment evaluates ONCE, stores the result server-side as a pending run and returns `pendingRunId`. `POST /api/runs/:id/save` promotes that exact pending run for the authenticated owner and never accepts a client-authored result. An anonymous pending run is bound to the session cookie; an unrelated owner receives 404 |
| Freshness | Present evidence that is not age-scored reports the truthful freshness state `present`. The max-age rule still yields `fresh`, `stale` or `missing` |
| Live access gate | A single shared gate (`app/lib/centaur-access.ts`) resolves live access for the landing page, the Check live endpoint and the Sources evidence ledger, so the three surfaces can never disagree. Live evidence requires ALL of: `CENTAUR_API_KEY`, `CENTAUR_LIVE_ENABLED=true` and `CENTAUR_ACCESS_TERMS_CONFIRMED=true` (the operator asserts partner access, licence and terms permit this use). The operator legal identity is NOT part of this gate: it gates the publication of the privacy notice and the terms, not the running of an assessment. | When any gate is missing the surface reports the truthful unavailable/fallback state and names the missing gates; the application never asserts an access or terms fact on the operator's behalf |
| Sentry page budget | One evidence read walks at most **25 cursor pages** (`DEFAULT_MAX_PAGES`), i.e. 25 of the 1000 hourly requests and up to 5000 events per read. The budget is deliberately below the provider allowance so a read never exhausts it; a read that reaches the cap reports the truthful `partial` state rather than silently claiming completeness |
| Documented error statuses | `400 INVALID_CURSOR`, `401 UNAUTHORIZED` / `API_KEY_OWNER_INELIGIBLE`, `403 FORBIDDEN` / `PARTNER_SUSPENDED` / `PARTNER_REQUIRED`, `422 VALIDATION_ERROR` / `AMBIGUOUS_IDENTIFIER` / `BUCKET_LIMIT_EXCEEDED`, `429 RATE_LIMITED`, `503 AUTHENTICATION_UNAVAILABLE`; the position-selection endpoint adds `413` and `504` |

**Endpoints Sentry uses**

| Endpoint | Scope | Purpose in Sentry |
|---|---|---|
| `GET /v2/events` | `events.read` | Trade events (`open`/`close`/`increase`/`decrease`). Filter with `assetRefs`, `traderRefs`, `directions`, `types`, `startTime`/`endTime`, `limit` (max 200), `cursor` |
| `GET /v2/messages` | `messages.read` | Source messages that carry the original post and attribution. Filter with `ids`, `traderIds`, `sourcePlatforms`, `startTime`/`endTime`, `limit`, `cursor` |
| `GET /v2/positions/open` | `positions.read` | Current open positions. No time bounds accepted |
| `GET /v2/positions` | `positions.read` | Position history selected by **open time** |
| `GET /v2/feed` | `feed.read` | Curated partner feed of source-message groups; `since` change polling is mutually exclusive with `cursor` |
| `GET /v2/assets` | `directory.read` | Asset/symbol resolution: `GET /v2/assets?search=BTC` returns the asset `id` used by `assetIds` |

**Evidence attribution model.** A trade event links to its source post through the nullable `messageId` (the opaque Source Message ID). `GET /v2/messages?ids=<id>` hydrates it. The message carries `source.platform` (`TELEGRAM` or `X`), `source.identity` (`displayName`, `handle`, `profileUrl`, `audienceCount`), and `source.preview` (`writtenAt`, `url`, `text`, `attachments[]`). There is no documented generic `attribution` string; attribution is structural and Sentry derives the label it displays. Sentry stores only the reference id, the original-post URL, the derived attribution label and the source timestamp — never the raw source text, which is sanitized before display and never persisted.

**Time semantics.** Feed/events/messages select rows inside the window; positions select by open time; summaries select by window overlap. Every list response returns `meta.serverTime`, and `meta.appliedTimeRange` reports the bounds actually applied when the request omitted them.

**Truthful states implemented in Sentry.** `present`, `missing`, `partial` (pagination capped), `incomplete` (an event could not be attributed to a source message), `denied`, `rate_limited`, `unavailable`. A live request never falls back to sample evidence; the configured per-policy missing/stale fallback applies instead.

### 5.2 Evaluation response (conceptual)

```json
{
  "runId": "Sentry-native run identifier",
  "pairRegistry": { "version": "registry version used", "source": "sample fixture | Sentry approved registry", "reviewedAt": "timestamp" },
  "verdict": "ALLOW | HOLD | BLOCK",
  "checks": [
    { "checkId": "stable rule identifier", "outcome": "pass | fail | unknown | not_applicable", "reason": "concise deterministic explanation" }
  ],
  "freshness": {
    "state": "fresh | stale | missing | partial | unavailable",
    "observedAt": "timestamp when known",
    "maxAgeApplied": "policy threshold and unit",
    "fallbackApplied": "configured action when applicable"
  },
  "evidence": [
    { "sourceType": "Centaur source category", "sourceId": "only if retention is permitted", "url": "only if permitted", "attribution": "when available", "sourceAt": "source timestamp when available" }
  ],
  "explanation": { "status": "not_requested | available | unavailable", "text": "optional non-authoritative explanation" }
}
```

- `verdict` is determined by explicit policy logic. AI response is stored/displayed separately and cannot modify it.
- **Approved verdict aggregation:** validation failures return schema errors, not verdicts. A failed enabled pair/side/order-type/size rule or `BLOCK` missing/stale-evidence fallback yields `BLOCK`; otherwise an unresolved required check or `HOLD` fallback yields `HOLD`; otherwise return `ALLOW` only when every enabled check passes or required evidence has an explicit `ALLOW` fallback. `unknown` is never silently mapped to pass; `not_applicable` is excluded from aggregation with its reason preserved.
- Missing numeric inputs stay missing/unknown, never `0`.
- Partial pagination/evidence sets must be represented as partial, not complete.
- Evidence identifiers/URLs are conditionally retained/displayed only after Centaur confirms permission.

### 5.3 Server API route proposals

| Operation | Method/route proposal | Auth | Side effect |
|---|---|---|---|
| Public sample check | `POST /api/checks/sample` | Public, rate-limited | Ephemeral assessment; no account persistence by default |
| Account check | `POST /api/checks` | Better Auth session | Creates Sentry-native run metadata, if user chooses saved mode |
| Agent check | `POST /api/v1/evaluate` | Per-agent credential | Returns advisory verdict; optional run record under owner retention policy |
| List/delete runs | `GET /api/runs`, `DELETE /api/runs/:id` | Owner session | Read/delete own Sentry run records |
| Create/update/delete policy | `/api/policies` | Owner session | Owner-scoped policy persistence |
| Agent credentials | `/api/agents`, `/api/agents/:id/credentials` | Owner session + CSRF/origin controls | Issue/revoke credential; plaintext shown only once |
| Source evidence | `GET /api/evidence/:reference` | Context-specific authorization | On-demand permitted source fetch; no durable source text cache |

Paths are proposed internal contracts, not an approved external compatibility promise. Version public agent API separately before launch. Enforce request validation, rate limits, authorization, safe logging, idempotency and abuse controls. Exact CSRF/session handling must match Better Auth and Workers runtime docs at implementation. CoinGecko synchronization is a scheduled server-side job, not a public request route; do not expose an endpoint that lets unauthenticated callers spend the API quota or change the global registry.

### 5.3a CoinGecko pair-candidate importer contract (verified 2026-12-14)

Sentry uses CoinGecko **only** to discover candidate crypto pairs for a curated registry. Prices, volumes, logos, trust scores and raw payloads are transient inputs and are never persisted as Sentry records. The contract below was verified against the official documentation (`https://docs.coingecko.com/reference/`) and is implemented in `app/lib/coingecko-client.ts` and `app/lib/pair-registry.ts`. The full research record is kept in `.research/coingecko-contract.md`.

| Item | Contract |
|---|---|
| Demo base URL | `https://api.coingecko.com/api/v3` with header `x-cg-demo-api-key` |
| Pro base URL | `https://pro-api.coingecko.com/api/v3` with header `x-cg-pro-api-key` |
| Query-string alternative | `x_cg_demo_api_key` / `x_cg_pro_api_key`. Headers are preferred; a key in a URL can leak into logs |
| Generic `x-cg-api-key` | **Not documented** as a valid authentication name |
| Key creation | `https://www.coingecko.com/en/developers/dashboard` → **+ Add New Key** |
| Plans / pricing | `https://www.coingecko.com/en/api/pricing` |
| Discovery endpoints | `GET /exchanges/list` (unpaginated id/name map) and `GET /exchanges/{id}/tickers` (paginated, 100 per page) |
| Stable pagination | `order=base_target` on `/exchanges/{id}/tickers` is the documented stable sort |
| Ticker fields used | `base`, `target`, `market.identifier`, `market.type`, `last_traded_at`, `is_stale`, `is_anomaly` |
| Ticker fields discarded | `last`, `volume`, `converted_*`, `logo`, `trade_url`, `token_info_url`, `trust_score`, `bid_ask_spread_percentage`, raw payload |
| Rate limits | Demo 100 req/min, Basic 300/min, Analyst/Lite 500/min, Pro 1000/min; monthly call credits apply per plan |
| Plan requirements | The exchange/ticker discovery endpoints are available on Basic and above. `/coins/list/new` is Analyst+ only and is not required by this importer |
| Errors | `429` rate limit; `401` missing/invalid key; `403` blocked; `500`/`503` transient. Application codes: `10002` missing key, `10005` plan restricted, `10010`/`10011` wrong key type, `10014` invalid parameter. The error body may be `status.error_code`/`status.error_message`, `error.status.error_code`/`error_message`, or a plain string `error` |
| Commercial terms | A **paid** plan is required for commercial use, and CoinGecko attribution ("Powered by CoinGecko" / "Data provided by CoinGecko") must be shown. The standard licence does not permit redistribution or resale of the data/API. Terms: `https://www.coingecko.com/en/api_terms`; attribution guide: `https://brand.coingecko.com/resources/attribution-guide` |

**No global endpoint returns every spot CEX pair in one request.** The importer therefore reads Sentry's own approved exchange allowlist and calls `GET /exchanges/{id}/tickers` per approved exchange with `order=base_target`, paginating until a short page is returned, with a hard page cap.

**Implementation gates.** The importer runs only when `COINGECKO_IMPORTER_ENABLED=true`, a `COINGECKO_API_KEY` is present, **and** `COINGECKO_TERMS_ACCEPTED=true` records that the operator accepted CoinGecko's commercial terms. If any of these is missing, the route answers `409` with the specific missing requirement and never calls the provider. It additionally reads only the exchange ids listed in `COINGECKO_APPROVED_EXCHANGES`; an empty allowlist means the provider is never called, because CoinGecko publishes hundreds of exchanges and only operator-approved venues may contribute candidates. Each approved exchange is read across every page under a 50-page cap. Candidate records are stored through the repository so approvals persist in the durable database, are owner-scoped, expire 24 hours after fetch, and are removed when the reviewing account is deleted.

### 5.3b Durable production persistence (decided 2026-12-14)

The shipped deployment is a React Router v7 Node serverless function on Vercel. A per-instance SQLite file is not durable, so Sentry's production persistence target is **managed Postgres**.

| Item | Decision |
|---|---|
| Provider | **Supabase Postgres** (operator decision, 2026-12-14). Project dashboard: `https://supabase.com/dashboard`; new project: `https://supabase.com/dashboard/projects/new` |
| Why | Supabase is the operator's chosen provider and gives a managed Postgres instance plus a dashboard, backups, and a direct connection path. The application talks plain Postgres, so the provider is swappable without changing repository code |
| Supabase connection modes | Transaction pooler (shared, port **6543**, IPv4) for application traffic; session pooler (shared, port **5432**, IPv4) or the direct host (`db.<project-ref>.supabase.co:5432`, IPv6 unless the IPv4 add-on is enabled) for migrations and schema checks |
| Pooling rules | In a serverless function the pool is capped at **1** connection. The transaction pooler is PgBouncer in transaction mode, so server-side prepared statements are disabled (`-c statement_cache_mode=never`) and the DDL migration runner refuses to run through port 6543 |
| SSL | Required for every hosted connection and enabled automatically by the pool resolver |
| Connection variables | `DATABASE_URL` (Supabase transaction pooler, port 6543 — used at runtime) and `DATABASE_URL_UNPOOLED` (session mode, port 5432 — used for migrations and schema checks). `DIRECT_DATABASE_URL` is accepted as an alias for the session-mode URL |
| Driver | `pg` against the pooled URL for this Vercel Node/Fluid runtime. The pool size, SSL and prepared-statement behaviour are resolved from the connection string, so the same code path serves Supabase and any other hosted Postgres |
| Auth storage | Better Auth runs against the same Postgres database through the Kysely Postgres dialect, so accounts and sessions survive a cold start. Without `DATABASE_URL` the app falls back to the local SQLite file and bootstraps its schema on boot |
| Repository | `app/lib/postgres-repository.ts` implements the same owner-scoped repository contract as the in-memory repository: policies, runs, agents, pair candidates, credential verification, and account deletion in a single transaction that removes the owner's runs, policies, agents and pair candidates without touching another owner's rows |
| Migrations | `npm run db:migrate` runs `scripts/db-migrate.mjs`, which applies the ordered schema SQL idempotently inside a transaction and records applied ids in `schema_migrations`. It refuses to use the transaction pooler and requires the session-mode URL. The SQL is embedded in `app/lib/migrations.ts` so it works from a bundled serverless function and is kept byte-identical to `migrations/*.sql` by a test |
| Cloudflare D1 | The D1 migrations and repository boundary are retained and remain D1-compatible, but D1 is not the primary Vercel database. D1 Time Travel is documented as 7 days on Workers Free and 30 days on Workers Paid; legacy snapshots are retained 24 hours; a deleted database can be undeleted for 7 days. Cloudflare does **not** publicly document immediate row-level erasure from history or a precise backup purge timestamp after deletion |
| Retention honesty | The 30-day encrypted-backup promise is an application-owned commitment, not a provider guarantee. Sentry deletes the owner's active records immediately on confirmed account deletion, and the app does not claim that a provider has already erased every historical copy. Confirming the provider-side erasure window is an operator/legal task |

### 5.4 Candidate D1 data boundaries

Persist only product/account records necessary for approved features:

- User/account/session tables required by the verified Better Auth D1 integration.
- `policies`: owner ID, user-defined policy name/configuration, max evidence age, missing/stale action, version, created/updated timestamps.
- `pair_registry` (global Sentry configuration, not an account role system): approved canonical `BASE/QUOTE`, asset IDs where unambiguous, source provider and market/exchange ID, first/last observed time, review status, reviewer/change reference and registry version. Changes enter production only through a maintainer-reviewed registry update; end users cannot change the global source registry.
- `pair_candidate_imports` (only after provider terms allow): minimal candidate pair/market identifiers and fetch timestamps, held temporarily for review and refreshed/deleted within 24 hours. Do not store provider prices, volumes, logos or raw payload as durable records.
- `runs`: owner ID (nullable only for ephemeral in-memory/session results; do not persist anonymous history without approval), submitted intent data only as permitted, policy version, verdict, per-check outcomes, timestamp, execution metadata, deletion timestamps/status as needed.
- `agents`: owner, label, creation/revocation times and credential hash/metadata. Never store a plaintext reusable credential.
- No Centaur source text, attachments or copied source snapshots as durable evidence. Source IDs/original URLs only after written permission and retention review.

Exact column types, encryption, data minimization, backup/restore deletion behavior and retention/legal policy must be reviewed before production. Approved target behavior: active records and linked records deleted immediately on confirmed user deletion; encrypted backups expire within 30 days, subject to verifying platform capabilities and legal constraints.

## 6. State ownership and transitions

| State | Owner/source of truth | Persistence |
|---|---|---|
| Auth session | Better Auth server session | Secure cookie/session per verified configuration |
| Form input | Check route until submit | In memory/session only for anonymous use; do not persist silently |
| Policy configuration | D1 server record; versioned | Until user deletes |
| Run verdict/checks | Server deterministic evaluation | Persist only when account-owned save behavior applies; until user deletes |
| Centaur content | Centaur API | Fetch on demand; no source-text snapshot persistence |
| Freshness/fallback | Server response tied to policy version and source observation | Store only permitted Sentry-native metadata |
| AI explanation | Optional provider response, separate from result authority | Retention unresolved; no Centaur data for prohibited use |
| Active nav/filters | URL when shareable, otherwise route-local | Respect privacy; never put secrets/private data into query string |

Important transitions: `idle → validating → fetching → evaluating → complete`; `fetching → partial/stale/missing/unavailable`; `complete → explanation_pending → explanation_available|unavailable`. On retry, retain input. Correlate responses by request/run ID so an older result cannot replace a newer one. Cancellation should stop client wait; server-side cancellation guarantees depend on platform/API and must not be claimed until implemented.

## 7. Security, privacy and external terms

### Disclosure and privacy-notice decisions

**Recommended advisory disclosure (use verbatim as working copy pending qualified legal review):**

> Sentry provides informational, advisory assessments only. It is not investment advice and does not guarantee safety, suitability, accuracy, or outcomes. Sentry does not place, route, or execute orders and does not hold funds or assets. Assessments depend on the submitted information, configured policy, available source data, and its freshness; results may be incomplete, delayed, or unavailable. The calling agent/operator independently decides whether to act and remains responsible for its decisions.

Show a concise version beside the public Check submit action and on Integrate before credential issuance; include the full disclosure in the footer/legal page and near every result. For account/agent onboarding, require an affirmative acknowledgement of the advisory boundary as an informational acknowledgement (not a waiver or a substitute for terms); do not block the no-login sample check with a legal checkbox unless counsel requires it. Avoid calling an outcome “safe,” “approved to trade,” or a guarantee. This expands the already approved working disclosure without changing the product's advisory-only boundary; final wording, placement and any financial-regulatory obligations require counsel review before public production.

**Privacy-notice approach:** publish a Sentry-specific notice before account creation or collection of personal data. Use data minimization and the already approved retention boundary. Notice categories must match actual implementation: (1) identity fields actually received through Privy authentication (for example a stable account identifier and email where supplied; do not assume profile fields); (2) necessary authentication/session and security events; (3) policy values, submitted trade-intent fields, deterministic results and user-selected saved run history; (4) agent labels, credential hashes, issue/revocation events and request metadata; (5) support/contact data only if a support channel is provided. Explain purposes, lawful basis where applicable, processors/vendors and regions, user controls/rights, security limits, cookie/session behavior, incident/contact channel, and effective date. State that no ads, sale of personal data, or optional analytics are used only if true. Anonymous sample input is sent to Sentry's server for deterministic assessment and may remain in the current browser session, but is not saved to account history or sent to Centaur, Gemini, or another external data/AI provider in sample mode; verify actual request, logging and hosting behavior before making this statement. Live Centaur content was unavailable until partner access and data-display terms were confirmed; that condition is now satisfied (confirmed 2026-12-15), so live content is served with the source and processing disclosed separately, and Centaur data is never disclosed or used in prohibited AI training/evaluation workflows. Gemini remains off.

Approved retention: user-saved Sentry records remain until user deletion; upon confirmed deletion, remove active-store records and linked records immediately, with encrypted backups expiring within at most 30 days. Account sessions have a seven-day maximum window, refreshed while active, with secure HTTP-only cookies and server-side logout/revocation. Do not promise a retention period for operational/security logs until one is implemented and verified; avoid logging full trade payloads, source content, secrets, or unnecessary identifiers. No cross-site tracking or nonessential cookies are approved. The data-controller/operator legal name, address, privacy contact, hosting/transfer locations, effective date and vendor list are configured for the current deployment. Exact legal bases/rights handling, incident process and qualified legal review remain deployment governance items; do not launch with empty placeholders. This is a product notice specification, not legal advice.

- Centaur API key is a Worker secret binding and is never sent to the browser. Request only the scopes required by the enabled policy checks.
- Privy app credentials and the Better Auth secret remain server-side. The production origin must be allowed in Privy; allow only safe same-origin return paths.
- Agent credentials: generate high-entropy random values, store only a cryptographic hash where feasible, display once, support revocation, rate limit and avoid logs. Exact cryptographic/version choice must be reviewed by security implementation owner.
- Account and policy endpoints enforce ownership server-side. Validate origin/CSRF behavior for cookie-authenticated mutations and use secure cookie attributes according to current Better Auth/Workers guidance.
- Escape/sanitize Centaur HTML. Treat fetched content as untrusted data and do not execute embedded scripts/markup.
- Centaur terms and hackathon decision: the current [Build with the API quickstart](https://docs.centaur.io/integrations/api-quickstart) explicitly says the starter app's fictional sample feed needs Node.js/npm but no account, and labels the content “Sample data”; switching to live mode requires a key. This is a direct no-wait path for a clearly labeled sample-data demonstration. The [Get access docs](https://docs.centaur.io/guides/overview/authentication) say active, email-verified accounts can create API keys, but the [Partner API Terms](https://docs.centaur.io/legal/partner-api-terms-of-service) (updated 2026-08-13) state the Partner Platform is for organisational business use and that Derived Data/Source Content display rights and fees depend on an applicable Order Form. The user reports no confirmed Sentry business/production access or display agreement. Therefore: proceed with the hackathon in isolated synthetic `SAMPLE DATA` mode; do not wait for Centaur, and do not represent sample fixtures as live or use Centaur's fictional sample content as real evidence. Keep live mode visible as unavailable with the actual configured fallback until written confirmation. The public docs do not establish Sentry eligibility, fee/terms outcome, credential scopes, or approval turnaround; no delay estimate can responsibly be promised. In parallel, ask Centaur in writing to confirm Sentry's eligibility, exact product/API scopes, public-demo/commercial display of source and derived data, attribution/link requirements, allowed retention/cache and deletion/suppression behavior, fees/Order Form and access/key turnaround. Do not use any live source before written approval. The terms also restrict source-content retention and prohibit Centaur data/derived data/source content from model training, fine-tuning, evaluation, validation, benchmarking or reinforcement-data use. This is a product/terms risk assessment, not legal advice.
- Do not add analytics, advertising, payment, or unrelated tracking without approval.
- Gemini unpaid-service data handling may involve human review/use to improve products. Optional AI remains off until an approved paid tier, data flow and terms are selected. Never route prohibited Centaur content into AI training/evaluation flows.
- Cloudflare Free quotas are finite; design explicit rate-limit, timeout and quota-exhaustion states. Do not promise unlimited free production operation.

## 8. Frontend module boundaries

Proposed structure after implementation authorization:
***
```text
app/
  routes/                 React Router route modules (public/auth/private destinations)
  features/check/         intent form, assessment request, result states
  features/policies/      guided creation, rule sheet, validation
  features/runs/          list/detail, filters, deletion
  features/sources/       evidence rendering and sanitization boundary
  features/integrate/     agent onboarding and credential UX
  components/             semantic shared UI when repeated use is real
  styles/                 CSS tokens, responsive and motion rules
server/
  auth/                   Better Auth/Google configuration
  centaur/                server-only API client, pagination and sanitization
  evaluator/              deterministic policy evaluation and versioning
  persistence/            D1 repositories and migrations
  credentials/            issue/hash/revoke agent keys
  ai/                     optional explanation adapter, disabled unless approved
```

Server-only modules must not be imported into client bundles. UI components display typed server states; they do not compute authoritative verdicts locally.

## 9. Responsive/accessibility architecture

- Single responsive web code path; mobile must complete all key workflows, including Check, result review, policy settings, Runs, evidence and Integrate.
- Gate Rail adapts to horizontal section strip on mobile; each destination is a normal focusable link.
- Result/status announcements use concise live regions; do not announce every feed update.
- All essential controls have labels and keyboard behavior; no hover-only details.
- Reduced motion uses static equivalent for Gate Trace and removes unnecessary transitions.
- WCAG 2.2 AA is a target pending testing, not a verified claim.
- Reflow at 200% zoom; request/response code may scroll within its own bounded region with copy control and accessible label.

## 10. External dependencies and planned source checks

| Dependency/service | Role | Approval/current status | Verification before install/use |
|---|---|---|---|
| React Router framework mode | App/runtime framework | Approved direction | Verify exact compatible stable release, Node/Vite requirements and security advisories |
| Cloudflare Vite plugin/Wrangler | Build, local Worker runtime and deployment | Approved platform direction | Verify exact package releases, security fixes, license, dev-server exposure and current platform limits |
| Cloudflare Workers/D1 | Runtime and product-native persistence | Approved | Confirm plan limits, migrations, backups and data deletion behavior |
| Privy | Google/email authentication and access-token verification | **Enabled in production** | Verify allowed origins, enabled methods, server-side token verification, session exchange and secret handling |
| Better Auth | Fallback sessions and optional direct Google OAuth | Implemented fallback | Direct Google credentials are optional; Privy is the active production provider |
| CoinGecko Basic API | Primary multi-venue pair-candidate discovery; server-only importer | Selected plan: $35/month or $29/month annual; live account and persistent-registry license confirmation required before connection | Verify plan and endpoint availability, attribution, and written permission for storing normalized Sentry-curated pairs/provenance; enforce bounded pagination, 100k monthly credits and 300 req/min; no vendor prices in verdict |
| Centaur Partner API | Evidence/context | Blocked/unconfirmed: user reports no production/business access or data-display agreement | Public docs show self-serve keys for active, email-verified accounts but Partner API terms require organisational business use and condition data-display rights/fees on applicable licence/Order Form. Obtain written eligibility, scope, fee, retention and deletion/suppression confirmation before live use. |
| Gemini | Optional explainer | Optional and off | Choose paid tier and approve prompt/data handling; separate from evaluator |
| Tailwind/UI kit/ORM/analytics | None currently | Not selected | Do not add unless a specific approved need arises; Gate 8 favors custom CSS, explicit routes and prepared D1 queries |

Project-specific source review is targeted, not exhaustive. Review on 2026-12-11 covered Centaur Get Access, Partner API Terms and sample/live quickstart; CoinGecko asset/ticker endpoints, pricing and API terms; CoinMarketCap market-pairs endpoint, plans and commercial terms; CoinPaprika markets, plans and Enterprise licensing; CCData API licensing; DEX Screener terms; and selected official venue catalogue/terms pages. Recheck current primary sources, license/terms and exact package/security information before implementation. No full vendor or package audit is claimed.

## 11. Failure, loading and lifecycle

| Operation | Loading | Failure | Recovery |
|---|---|---|---|
| Public sample check | Pending; disable duplicate submit | Invalid input, rate limit, Centaur failure, incomplete data, rule failure | Preserve form; show exact source status and policy fallback; retry safely |
| Account check | Pending with selected policy/version | Auth/session, scope, data or evaluation error | Keep inputs and selected policy; authorize on server; retry with request correlation |
| AI explanation | Secondary pending state | Disabled, timeout, quota or provider error | Preserve completed verdict/evidence; label explanation unavailable |
| Save policy/run | Pending save | Validation, network or D1 quota | Keep edits/input; show retry; do not claim saved until server confirms |
| Delete | Confirmation then pending | Server failure | Retain item and offer retry; do not remove optimistically without recovery |
| Agent credential | One-time reveal after server success | Generation/save/network error | Never reveal partial key; allow safe retry or revoke confirmed credential |
| Pair-catalog sync | Scheduled daily, bounded to maintained asset/exchange scope | Key/terms denial, quota/rate limit, stale/anomalous rows, partial pagination | Retain last complete approved registry; flag import incomplete for maintainer; never auto-approve or alter verdict source |
| Evidence fetch | On demand | Not found, suppression, permission, rate limit | Show unavailable, no stale cached content |
| Landing image (`assets/hero-image.jpg` in the user-provided Sentry repository) | Load as-is; reserve dimensions and use responsive delivery without altering the image | Asset unavailable/decode failure | Flat Clearance fallback, maintain contrast and SVG linework |

Stop timers/listeners on route change; abort browser requests when safe; guard stale responses with request IDs. Respect Workers CPU/request limits and surface quota exhaustion rather than silently returning a permissive verdict.

## 12. Build milestones and implementation status

1. Use the approved rule IDs, exact units and evaluation order in §5.2; retain user-entered thresholds with no defaults.
2. For the hackathon, proceed in isolated synthetic `SAMPLE DATA` mode and use a static sample-only pair set; do not wait for Centaur or connect a pair feed.
3. Ask Centaur for written Sentry-specific access, scope, display, retention/deletion and fee/Order Form confirmation in parallel. Keep live mode unavailable until confirmation; access turnaround is not publicly established.
4. Verify current compatible versions, security advisories, licenses, platform limits and privacy/data-handling details for selected services before any implementation.
5. Initialize the project only after explicit build authorization; configure React Router framework mode and Cloudflare Vite/Workers bindings with secrets excluded.
6. Implement Privy Google/email authentication with Better Auth fallback and the approved session/redirect policy; verify account gating.
7. Implement D1 migrations, owner-scoped policies/runs and deletion behavior; no Centaur source snapshots.
8. Implement deterministic evaluator with the exact catalog and typed response/error contract; add freshness policy and rule version handling.
9. Implement Centaur server adapter only after permission confirmation; pagination, rate limiting, sanitization, freshness and incomplete-state behavior.
10. Build the five Gate Rail destinations and landing decision branch; sample fixtures must use the real evaluator and never represent live data.
11. Add optional explanation only if separately approved; enforce the non-authoritative boundary and data restrictions.
12. Validate responsive/accessibility, security, API behavior, deletion, privacy notice and production configuration before deployment authorization.

## 13. Consistency checklist

- Verdict is deterministic and independent of optional AI.
- UI and API both distinguish stale, missing, partial, unavailable and denied states.
- Public demo is no-login; account required only for durable saved work and agent credentials.
- Agent endpoint authenticated; browser never holds Centaur/API secrets.
- Runs and policies persist until user deletion; Centaur source content is not durable evidence.
- All five approved destinations appear in desktop/mobile navigation.
- Policy creation starts guided and contains no invented default rules.
- Check retries preserve intent; AI errors do not hide result; no route can execute an order.
- Frontend screen order, CSS tokens, data contract and build sequence agree with `FRONTEND_SPEC.md` and `BUILD_GUIDE.md`.
### Legal publication contract

Each notice is gated independently and its loader returns a 404 plain-text response until every fact it needs is supplied:

| Notice | Required facts |
|---|---|
| Privacy | `OPERATOR_LEGAL_NAME`, `OPERATOR_LEGAL_ADDRESS`, `PRIVACY_CONTACT_EMAIL`, `LEGAL_PROCESSORS`, `LEGAL_TRANSFER_LOCATIONS`, `LEGAL_EFFECTIVE_DATE` |
| Terms | `OPERATOR_LEGAL_NAME`, `OPERATOR_LEGAL_ADDRESS`, `PRIVACY_CONTACT_EMAIL`, `LEGAL_EFFECTIVE_DATE`, `TERMS_GOVERNING_LAW` |

The footer renders each link only when that notice is published, so a published link always resolves and an unpublished notice is never reachable. Production currently publishes both notices with the operator's configured identity/contact, processors, transfer locations, effective date and governing law.
