# Sentry — Build and Verification Guide

## Purpose and status

This guide records the approved implementation and verification order. The application now exists, is deployed on Vercel, uses Supabase Postgres, uses Privy for Google/email account authentication, publishes the privacy notice and terms, and has live Centaur evidence enabled. CoinGecko commercial activation, D1 portability and optional AI remain operator-gated.

The product boundary is advisory: a proposed trade is evaluated, not executed. Do not add an exchange/broker, wallet, custody, order submission or guarantee of safety/profit.

## 1. Approved scope to build

1. Public landing page first, with approved heading and copy, Gate Sequence and real interactive decision branch.
2. Public no-login Check with two isolated modes built in parallel: default `SAMPLE DATA` fixtures run through the actual deterministic evaluator; separate server-side `LIVE CENTAUR` adapter, mode selection and UI states are also implemented now. Live Centaur activation has occurred after access, data-use terms and enablement were confirmed; if any gate later becomes unavailable, show the true unavailable state and configured fallback. Anonymous results remain current-session only. Never fall back from live to fixtures or label fixtures as live.
3. Five Gate Rail destinations: Check, Runs, Policies, Sources, Integrate; all key workflows usable on mobile.
4. Deterministic policy evaluation with `ALLOW/HOLD/BLOCK`, check-level explanations, permitted Centaur evidence references and freshness.
5. Per-policy maximum evidence age and explicit missing/stale fallback; result reports the age and fallback used.
6. Account onboarding only when saving runs/policies or connecting an agent. Saved account runs/policies persist until user deletion.
7. Authenticated agent endpoint and Integrate flow for per-agent credential issue/revoke, example request and non-executing test.
8. Optional AI explanation only if separately approved/configured; it cannot change deterministic outcome. AI failure leaves verdict/evidence usable.
9. Clearance light design, neutral sans + tabular mono, semantic-only verdict colors, restrained motion, reduced-motion alternative and Gate Trace.
10. Landing-only atmospheric image and technical SVG linework. Use the user-supplied, already-reframed 16:9 image [`assets/hero-image.jpg`](https://github.com/dr4ken-soul/Sentry/blob/main/assets/hero-image.jpg) as-is; do not reframe, crop, recolor or restyle it. Use a flat surface fallback if unavailable. Use the supplied [`sentry-logo.png`](https://github.com/dr4ken-soul/Sentry/blob/main/assets/sentry-logo.png) and [`sentry-favicon.png`](https://github.com/dr4ken-soul/Sentry/blob/main/assets/sentry-favicon.png), with symbol only and no wordmark.

## 2. Before implementation

> **Current implementation note.** The milestones below are the original build sequence and are retained as historical design rationale. For the shipped implementation, use sections 3a and 4 as the current configuration and verification guide. The shipped runtime is Vercel React Router with Supabase Postgres; Workers/D1 is a portability boundary, not the production deployment. The shipped CoinGecko importer is an authenticated review action, not a scheduled 20-hour sync.

### Product decisions and remaining gates

**Already approved:**
- FIX Latest `NewOrderSingle` / FIX JSON v1 crypto-spot profile, `BASE/QUOTE`, Market/Limit, Buy/Sell, required core fields, required TIF Day/GTC/IOC/FOK; see `APP_BLUEPRINT.md` §5.2. The intent is inert assessment input, never forwarded to a venue.
- Configurable policy catalog: allowed pairs; allowed side/order type; max base quantity; limit-order quote-notional cap when directly calculable; required Centaur evidence presence/freshness. User enters rule values; no rules or numeric thresholds are pre-enabled. Missing/stale fallback is ALLOW/HOLD/BLOCK; new policies default to HOLD.
- Individual accounts; self-service Google or email authentication through Privy; no teams/workspaces/roles.
- Working advisory disclosure approved pending legal review; active user records and linked data deleted immediately after confirmed deletion; backups expire within 30 days, subject to platform/legal verification.
- The selected hero image and symbol-only logo/favicon are already in the repository; use each supplied file as-is. Do not add a wordmark.

**Settled execution guidance and external gates:**
- The Sentry-owned, provenance-tracked registry and manual pair review are approved. **CoinGecko Basic is the selected production candidate feed**, not an unresolved alternative search: $35/month monthly or $29/month billed annually, 100k monthly calls, 300 requests/minute, mandatory attribution. Implement the server-side ticker importer described in `APP_BLUEPRINT.md` §5.2 only after written confirmation that Sentry's customer-facing curated registry fits the plan terms. The live feed is not needed for the isolated hackathon sample demo; use the sample-only fixture there.
- Use the stable rule IDs, exact units and deterministic order in `APP_BLUEPRINT.md` §5.2. User-set values only; do not add preset thresholds or enabled rules.
- Session policy is approved: seven-day maximum, secure HTTP-only cookie, refreshed while active, server-side invalidation on logout/revoke. Verify the chosen auth implementation supports this exact behavior.
- Both paths are implemented: the isolated synthetic `SAMPLE DATA` path uses the actual deterministic evaluator, while the separate server-side `LIVE CENTAUR` adapter is enabled after partner access and terms confirmation. If any live gate becomes unavailable, show the true unavailable/fallback state. Never mix fixtures into live mode or present sample content as live.
- In parallel, request written Centaur confirmation of eligibility, exact scopes, public demo/commercial display and derived-data rights, attribution, retention/deletion/suppression, fees/Order Form, and key/access timing. The public docs do not establish Sentry's eligibility or turnaround.
- Use the advisory disclosure/privacy approach in `APP_BLUEPRINT.md` §7 as working product policy. Require qualified legal review and verified operator/vendor/contact/transfer facts before publication; do not invent legal details or ship empty placeholders.
- Gemini remains off and is not part of v1 unless separately approved for implementation, plan, data flow and terms.
- Verify Supabase backup expiry and deletion behavior for production; target is immediate active-store deletion and encrypted backup expiry within 30 days, subject to platform/legal constraints. Cloudflare backup caveats apply only to the optional D1 portability boundary.

### Source and security review

1. Re-fetch current official React Router, Vercel/Supabase, Privy, Better Auth and Centaur docs applicable to selected versions.
2. Review exact package release, license, supported runtime, security advisories and configuration guides before install. Prior web searches are discovery only.
3. Review Centaur Partner API terms with the project owner and confirm an Order Form/access scope before production.
4. Verify current Cloudflare Workers/D1 limits, build/deploy pricing and free-tier behavior. Free-first is not unlimited-free.
5. Record audited sources, versions/revisions, pages/files read and incomplete coverage in project notes. Only audit project-relevant sources; do not imply the complete supplied catalog was audited.

## 3. Build sequence

### Milestone 1 — Project foundation

- Create the project only after explicit build request.
- Initialize React Router framework mode with the currently compatible Cloudflare Vite plugin and Worker config.
- Keep dev server configuration from exposing `.env`, `.dev.vars`, source files or credentials. Ignore local secret files in version control.
- Establish CSS variables from the `Clearance` token table in `FRONTEND_SPEC.md`; implement responsive shell and Gate Rail before page-specific embellishment.
- Add local-only config examples without real credentials. Do not connect Cloudflare or deploy at this milestone.

**Exit evidence:** clean install/build; routes render locally; secret files excluded; no external account action.

### Milestone 2 — Authentication foundation

- Configure Privy for Google and email authentication, with the server verifying Privy access tokens and issuing Sentry's signed session cookie; retain Better Auth as a fallback boundary.
- Register exact allowed origins in Privy for local, preview and production environments. Keep `PRIVY_APP_ID`, `PRIVY_APP_SECRET`, the auth secret and provider credentials in server-only environment bindings.
- Allow self-service individual accounts for Google or email; no team/workspace roles in v1.
- Target a seven-day session window refreshed while active, secure HTTP-only cookie, and server-side invalidation on logout. Implement safe return paths, state validation, session hydration, and error/cancel states.
- Apply auth only to durable save/policy and integration credential operations; public demo remains usable without login.

**Exit evidence:** successful sign-in/out in authorized test environment; callback rejects unsafe redirects; unauthenticated users can still use sample demo; secrets absent from client build and logs.

### Milestone 3 — D1 schema and owner-scoped persistence

- Create migrations for Better Auth schema and Sentry-owned policies, runs and agent metadata after the verified adapter requirements are known.
- Store versioned policy configuration and deterministic result metadata. Do not persist Centaur text/attachments as durable evidence.
- Store only a verifier/hash for agent credentials; reveal plaintext once at creation; support revocation.
- Implement owner-scoped queries and deletion. Confirm deletion affects linked run/policy/credential records as designed.
- Anonymous assessment remains ephemeral and never appears in durable account history unless the user explicitly saves after onboarding.

**Exit evidence:** migration forward/backward strategy documented; cross-account access tests reject; user deletion clears required records; no source snapshots stored.

### Milestone 4 — Deterministic evaluator and freshness policy

- Define strict validated types for intent, policy version, Centaur input, check outcomes and result.
- Build pure deterministic rule evaluation separately from route/UI code.
- Make unknown/missing input a distinct outcome; never coerce to zero or treat unknown as pass.
- Implement policy maximum evidence age and configured missing/stale fallback using `ALLOW`, `HOLD`, or `BLOCK`; new policies default to `HOLD`.
- Add request/run correlation so delayed older responses cannot overwrite a newer result.
- Run action is immediate evaluation only. No route, client or test fixture may call a trade execution operation.

**Exit evidence:** unit cases for every verdict path, unknown/missing data, freshness boundary, configured fallback, partial input and rule failure; identical inputs/policy/version produce identical verdict/check outcomes.

### Milestone 5 — CoinGecko pair-candidate importer (selected provider; license gated)

CoinGecko Basic is the selected production pair-candidate provider. Do not start live requests or persist candidates until the account plan is active and written confirmation covers Sentry's customer-facing curated pair registry and normalized provenance storage. This milestone is separate from the Centaur evidence adapter; the two feeds never share fixtures or verdict authority.

- Keep the key in a Cloudflare Worker secret and make requests only from the server using `x-cg-pro-api-key`.
- Resolve assets through `/coins/list`; never map an ambiguous symbol to an asset automatically. Get active venue IDs from `/exchanges/list`; query `/coins/{id}/tickers` for the curator-maintained asset set and include only rows whose market ID maps to an active CEX and whose market is verifiably spot. Sort by volume for review convenience and paginate all required pages (100 tickers per page).
- Use only ticker pair identity, market/exchange ID and source/fetch timestamps for candidate provenance. Exclude DEX/unknown market rows in v1 because the selected canonical symbol schema has no chain/contract identity. Do not use CoinGecko price, volume, trust score or market metrics to determine Sentry's verdict.
- Run a bounded sync no less frequently than every 20 hours for only the curated asset/exchange set; expire temporary vendor rows within 24 hours. Respect the 300 requests/minute plan limit and 100,000 monthly credits; estimate credits as requests/pages × sync frequency and track returned credit usage. Disable paid overage billing (published at $0.0005/call) or enforce a hard stop before the quota is exhausted; alert the maintainer at 70% and 90%. Back off on 429 and transient 5xx; never scrape the website.
- Keep imported candidates in a review queue. A Sentry maintainer approves each new pair; write only the Sentry-owned normalized pair, allowed source reference/identifier, observed time and review record to the approved registry. No raw response, price, volume or logos are retained as durable registry data.
- If any required page fails, mark the import incomplete and retain the last complete registry. Do not delete or empty the approved registry based on a partial feed. Runtime trade evaluation reads the last approved registry snapshot and never calls CoinGecko inline.
- Show mandatory CoinGecko attribution/hyperlink wherever provider-derived data is displayed. This is an integrated source, not a raw data resale/API proxy.

**Exit evidence:** contract/plan rights documented; unit tests for duplicate symbols, ID mapping, pages, stale/anomalous rows, currency distinctions and incomplete imports; quota calculation and rate-limit handling tested; reviewer approval required; no price/volume enters verdicts; no API key in client bundle or logs.

### Milestone 6 — Centaur adapter and live mode (build now, activate permission gated)

Build the adapter and live-mode UI/state handling alongside `SAMPLE DATA`; do not postpone this code milestone while partner access is pending. Until the access and terms gates are confirmed, use contract tests/mocks only, keep actual Centaur requests disabled, and show the honest unavailable state. Do not present fixture responses as live.

- Keep the API key in a server-side Vercel environment secret in production (or a Worker secret in the portable deployment); route all requests server-side.
- Request minimum required scopes for the configured checks; do not request all available scopes.
- Implement documented cursor pagination and bounded feed semantics. Do not rely on `since` alone to detect removals.
- Preserve applied time range and partial/incomplete state. Distinguish events, positions, trade views and source messages; do not merge separate ID spaces.
- Sanitize returned HTML/source text before display. Re-fetch evidence on historical review; show unavailable if absent.
- Attach attribution/original link when permitted. Do not persist source text/attachments. Persist source identifiers/URLs only after explicit Centaur confirmation.
- Map permission denial, unavailable, stale, missing, rate limit and incomplete pagination to distinct typed states; fail closed only according to the selected policy, never silently allow.

**Build exit evidence:** adapter contract tests and mocked integration tests pass; pagination, typed error states and sanitization are verified; no credential appears in client code or logs; fixtures remain visibly labeled and never appear as live. **Live activation evidence, still pending the external gate:** authorized partner credentials, confirmed permitted use, then successful real-data smoke test and end-to-end verification.

### Milestone 7 — Public workbench and result surfaces

- Build landing page first, followed by Check, Runs, Policies, Sources and Integrate.
- Landing Gate Sequence uses the real deterministic evaluator. Synthetic fixtures may be used only in the visibly labeled `SAMPLE DATA` mode; no canned verdict. The separate live path shows true unavailable/fallback until Centaur permission is confirmed; never mix fixtures with live evidence.
- Check preserves form input on retry; result/evidence/freshness appear together.
- Runs uses list/detail and keeps filters/position on return. Anonymous history remains session-only; account history is owner-scoped and deletable.
- Policies starts with guided creation and no default rule set; later edits use Rule Sheet.
- Sources presents allowed evidence with origin, attribution and freshness; absent/restricted sources are visibly unavailable.
- Integrate implements onboarding, per-agent credential issue/revoke, authentic example request and non-executing test.
- Gate Rail presents all five destinations on desktop and mobile.

**Exit evidence:** all approved routes direct-load/refresh; no hover-only controls; mobile flow complete at 360px; no fake/live ambiguity.

### Milestone 8 — Optional AI explanation (only after separate approval)

- Add only if user approves the provider, paid tier, data boundary and cost.
- Keep invocation server-side and independent from verdict calculation.
- Pass only allowed evidence/context. Enforce Centaur restrictions on all prompts, logs and provider retention.
- Return explanation state separately; AI timeout/failure does not alter or hide verdict/evidence.
- Clearly label explanation as AI-generated; cite only supplied evidence, never invent a source.

**Exit evidence:** tests prove AI cannot write verdict/check fields; provider failure leaves deterministic result; prompt/data audit confirms no prohibited Centaur use.

### Milestone 9 — Visual polish, assets and accessibility

- Apply exact token values and component recipes from `FRONTEND_SPEC.md`.
- Use the supplied `assets/hero-image.jpg` from the Sentry repository as-is; it is already reframed to 16:9. Do not reframe/restyle/recolor it. Optimize responsive delivery without changing the asset, reserve aspect ratio, lazy-load where appropriate and retain flat fallback.
- Add technical SVG linework as decorative and non-evidence; ensure it does not reduce text contrast.
- Use the supplied [symbol-only logo](https://github.com/dr4ken-soul/Sentry/blob/main/assets/sentry-logo.png) and [favicon](https://github.com/dr4ken-soul/Sentry/blob/main/assets/sentry-favicon.png) from [`assets/`](https://github.com/dr4ken-soul/Sentry/tree/main/assets). Do not add a wordmark or alter/fabricate either asset. The black logo is used with transparency on the light site background (`#F4F6F8` canvas, `#FFFFFF` surface); if a favicon tile is needed, use `#F4F6F8`.
- Implement Gate Trace after completed result only; reduced motion uses static highlight. Keep reading/control content still.
- Test keyboard, focus, screen-reader status, zoom, contrast and status distinction; WCAG 2.2 AA is target, not presumed compliance.

**Exit evidence:** screenshots at phone/tablet/desktop and 200% zoom; contrast measurements; keyboard/screen-reader pass; reduced-motion state captured.

### Milestone 10 — Deployment and operations

- Configure production secrets through Vercel environment variables; ensure required secrets are declared and missing configuration fails clearly. Cloudflare secret bindings apply only to the portable Workers deployment.
- Configure allowed origins, Privy methods/origins, Better Auth fallback settings, agent API auth, rate limits and provider/database settings per environment. D1 bindings apply only to the portable Workers deployment.
- Deploy only after account, domain, costs and data-handling implications are approved.
- Enable observability without logging secrets, full credentials or unnecessary sensitive intent/source content.
- Document quota handling, migration/rollback, secret rotation, credential revocation and deletion procedures.

**Exit evidence:** production smoke test with authorized credentials; security checks; restore/deletion drill; cost/limit monitoring and user sign-off.

## 3a. Environment configuration and where each value comes from

The application ships with every integration implemented. Each integration activates only when all of its required environment values and operator flags are present, so no code change is needed to go live.

| Variable | Purpose | Where to obtain it |
|---|---|---|
| `BETTER_AUTH_SECRET` | Signs sessions and cookies. Must be at least 32 characters of high entropy | Generate locally, e.g. `openssl rand -base64 48`, then set it in the Vercel project environment variables |
| `BETTER_AUTH_URL` | Public origin of the deployment, e.g. `https://sentry-ten-gold.vercel.app` | The live URL of this deployment |
| `BETTER_AUTH_TRUSTED_ORIGINS` | Comma-separated origins accepted for auth callbacks | The same public origin |
| `PRIVY_APP_ID` / `PRIVY_APP_SECRET` | Privy authentication application credentials | Create/configure the Privy app, enable Google and email, register allowed origins, then store both values as server-only Vercel secrets |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Better Auth fallback Google credentials | Optional fallback configuration; Privy is the active production provider |
| `DATABASE_URL` | Supabase Postgres connection string for durable storage (application traffic) | Supabase dashboard → your project → **Connect** → copy the **Transaction pooler** URI (port `6543`) |
| `DATABASE_URL_UNPOOLED` | Supabase session-mode connection string used for migrations and schema checks | Same dashboard → **Connect** → copy the **Session pooler** URI (port `5432`), or the direct `db.<project-ref>.supabase.co:5432` host when the IPv4 add-on is enabled |
| `CENTAUR_API_KEY` | Centaur Partner API key | `https://app.centaur.io/settings/api-keys` |
| `CENTAUR_LIVE_ENABLED` | Enables live Centaur reads (`true`) | Set after the Centaur permission and Order Form are confirmed |
| `COINGECKO_API_KEY` | CoinGecko API key | `https://www.coingecko.com/en/developers/dashboard` |
| `COINGECKO_IMPORTER_ENABLED` | Enables the pair-candidate importer (`true`) | Set after the operator accepts the applicable CoinGecko terms and confirms the plan/use is permitted |
| `COINGECKO_TERMS_ACCEPTED` | Records acceptance of CoinGecko's commercial terms (`true`) | Set after the operator has accepted the terms at `https://www.coingecko.com/en/api_terms` |
| `COINGECKO_APPROVED_EXCHANGES` | Comma-separated CoinGecko exchange ids the operator approves for candidate discovery, e.g. `binance,kraken,coinbase` | The operator's own approved venue list. An empty value means the importer never calls the provider |
| `COINGECKO_PRO` | Set to `true` when the key is a paid Pro key, which selects the Pro API root | Set from the CoinGecko plan in the dashboard |
| `AGENT_CREDENTIAL_PEPPER` | Pepper used to hash agent credentials | Generate locally, e.g. `openssl rand -base64 48` |
| `AUTH_DATABASE_PATH` | Local SQLite path used only when `DATABASE_URL` is absent | Any writable path; defaults to `.data/sentry.sqlite` locally |
| `AI_PROVIDER` / `AI_API_KEY` | Optional non-authoritative explanation provider | The provider's console; the app stays fully functional without it |
| Privacy legal variables | `OPERATOR_LEGAL_NAME`, `OPERATOR_LEGAL_ADDRESS`, `PRIVACY_CONTACT_EMAIL`, `LEGAL_PROCESSORS`, `LEGAL_TRANSFER_LOCATIONS`, `LEGAL_EFFECTIVE_DATE` | The operator's own details and deployment facts |
| Terms legal variables | `OPERATOR_LEGAL_NAME`, `OPERATOR_LEGAL_ADDRESS`, `PRIVACY_CONTACT_EMAIL`, `LEGAL_EFFECTIVE_DATE`, `TERMS_GOVERNING_LAW` | The operator's own details and governing-law choice |

**Local run.** `npm run build` then `npm start`. The start script resolves the built server bundle (including the hashed Vercel-preset directory), loads `.env` automatically, and prints the URL it serves on.

**Database migrations.** The deployed application applies its own idempotent schema at boot (`app/lib/schema-bootstrap.server.ts`), so a deployment creates the tables itself and no manual command is needed. `npm run db:migrate` remains available for an operator who wants to apply the schema explicitly; it must run against a session/direct connection and refuses to run through the Supabase transaction pooler (port `6543`).

**Supabase connection summary.** `DATABASE_URL` = Transaction pooler, port `6543`, used at runtime. `DATABASE_URL_UNPOOLED` = Session pooler, port `5432`, used for migrations. The pool is capped at one connection, SSL is always enabled, and server-side prepared statements are disabled because the transaction pooler is PgBouncer in transaction mode.

**Live access status.** Confirmed 2026-12-15: the Centaur partner account and its data-display terms are confirmed, so the condition in this section is satisfied and live evidence is enabled.

**Live evidence gate.** Live Centaur evidence is available only when every gate is satisfied: `CENTAUR_API_KEY`, `CENTAUR_LIVE_ENABLED=true` and `CENTAUR_ACCESS_TERMS_CONFIRMED=true`. The operator's legal identity is deliberately not part of this gate; it is required to publish the privacy notice and the terms, not to run an assessment. The gate is shared by the landing page, `POST /api/checks/live` and the Sources evidence ledger (`app/lib/centaur-access.ts`), so those surfaces always agree. If a gate is missing, the app reports the truthful unavailable/fallback state and names the missing gates — it never substitutes sample evidence into a live path and never fabricates a live verdict.

**Legal publication.** The privacy notice and terms are published in production with the operator's configured identity, email address/contact, processors, transfer locations, effective date and governing law. The publication mechanism remains gated: each notice is independently published only when every fact it needs is present, and its loader returns a 404 plain-text response until then. Privacy needs `OPERATOR_LEGAL_NAME`, `OPERATOR_LEGAL_ADDRESS`, `PRIVACY_CONTACT_EMAIL`, `LEGAL_PROCESSORS`, `LEGAL_TRANSFER_LOCATIONS` and `LEGAL_EFFECTIVE_DATE`. Terms needs `OPERATOR_LEGAL_NAME`, `OPERATOR_LEGAL_ADDRESS`, `PRIVACY_CONTACT_EMAIL`, `LEGAL_EFFECTIVE_DATE` and `TERMS_GOVERNING_LAW`. The routes stay registered so a published footer link always resolves, and the footer shows a link only once that notice is published.

**Live pair registry.** A live assessment additionally needs the maintained Sentry-approved pair registry: `SENTRY_PAIR_REGISTRY_VERSION`, `SENTRY_PAIR_REGISTRY_REVIEWED_AT` and `SENTRY_PAIR_REGISTRY_REVIEW_STATUS=approved`. Without it, live evaluation fails closed with 503 rather than reporting the sample fixture.

**AI explanation.** The explanation is optional and independent: set `AI_PROVIDER` and `AI_API_KEY` to enable it. `POST /api/explain` never returns a verdict, so an AI failure never changes the deterministic assessment.

**Privy authentication status.** Production account authentication uses Privy with Google and email enabled. `PRIVY_APP_ID` and `PRIVY_APP_SECRET` are configured in Vercel production and the allowed production origin is registered. The browser opens the Privy modal; after asynchronous completion the server verifies the Privy access token before issuing Sentry's signed HttpOnly session cookie. Direct Better Auth Google OAuth remains an optional fallback and is not required for production sign-in.

## 4. Verification matrix

| Area | Required verification |
|---|---|
| Product boundary | Every route and endpoint has no order execution, custody or funds side effect; advisory copy visible. |
| Auth | Privy Google/email login, token verification and session exchange; Better Auth Google fallback separately when used; safe return path, logout, session expiration and public demo no-login path. |
| Authorization | Cross-account policy/run/credential access rejected; agent credential scoped to owner and allowed policy. |
| Evaluation | Deterministic rules, all ALLOW/HOLD/BLOCK paths, unknowns, partial results, freshness threshold boundaries, fallback, invalid request, duplicate request and stale response races. |
| Pair registry / CoinGecko | Plan/license covers the Sentry use; server-only key; IDs not symbols; CEX-only ticker data, full pagination, daily bounded import, credit/rate budget, stale/anomaly filtering, manual review, duplicate/currency handling, attribution, incomplete-import retention, no vendor price in verdict. Implemented in `app/lib/coingecko-client.ts` and `app/lib/pair-registry.ts`: the client selects the Demo/Pro base URL and header, classifies every documented error code, retries only transient failures, and paginates `/exchanges/{id}/tickers` with `order=base_target` under a hard page cap. The projection keeps only base, target, exchange id and observation time, and discards price, volume, logos and raw payloads. |
| Centaur | Minimum scopes, pagination, bounded window, rate limits, unavailable/denied/stale/partial states, sanitized HTML, attribution/original link, deletion/suppression response. Implemented against the verified v2 contract in `app/lib/centaur-client.ts`: `x-api-key` authentication, the documented success/error envelopes, cursor pagination with a page cap of **25 pages** (25 of the documented 1000 hourly requests, up to 5000 events per read), and typed failure states for denied, rate-limited, invalid and unavailable responses. The evidence adapter reads trade events and hydrates their source messages for attribution, and never persists raw source text. |
| Persistence | Anonymous session only; saved runs/policies remain until user deletion; deletion and dependent data behavior verified; source text absent from the database. The Postgres repository is covered by owner-scoping and transactional-deletion tests against a stub pool; account deletion removes the owner's runs, policies and agents in one transaction and leaves other owners' rows untouched. |
| AI | Optional only; no decision authority; failure isolation; approved paid-tier/data behavior; no prohibited Centaur training/evaluation usage. |
| UI | All five destinations desktop/mobile; keyboard; 360px, tablet, desktop, 200% zoom; no horizontal overflow; safe focus and browser back. |
| Motion | Gate Trace only after completed assessment; static reduced-motion equivalent; no blocking input or fake progress. |
| Assets | Use the repository hero image as supplied at 16:9 without further edits or reframing; flat fallback; brand only if supplied. |
| Secrets | Search built client assets, source maps, logs and network requests for secret leakage; rotate immediately if exposed. |
| Platform limits | Test Vercel/Supabase/provider quota and timeout behavior with graceful unavailable states; retain Workers/D1 tests for the portability path. |

## 5. Release and definition of done

- User has approved the final spec, blueprint, project instructions and build plan.
- Every approved route, flow, state and API contract is implemented or explicitly reported as externally blocked with user approval; no silent omissions.
- All verification in §4 is run and results recorded. Do not state “passed” without evidence.
- Centaur production permission, terms, data-retention/source-link policy and disclosures were confirmed before live launch on 2026-12-15.
- No secrets in client bundle/logs; account and agent access controls verified.
- Responsive/accessibility review completed; no unsupported metrics, fake live data or fabricated assets.
- Deployment only after explicit user authorization and account/cost approval.

## 6. Complete Implementation Rule

**Standing MUST instruction.** When the user says “build completely,” implement every requested and approved feature, function, integration, configuration and deployment from beginning to end, including real integrations, tests and verification. Do not silently omit, postpone or downgrade approved scope. The only acceptable remaining steps are credentials/secrets that require the user and final live testing/confirmation that requires user participation. If a permission or external dependency blocks work, state the exact blocker and what is needed; never claim completion while work is unfinished. This rule does not authorize implementation before the user explicitly asks for it.