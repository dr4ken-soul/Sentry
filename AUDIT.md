# Implementation audit

Status: **PARTIAL — audited implementation fixes pass all local gates; production authentication and legal notices are live, while optional paid-feed and portability gates remain external**.

## Implemented and verified in this pass

- Evidence fallback semantics now distinguish explicit `ALLOW`, `HOLD`, and `BLOCK`; unresolved evidence checks remain `unknown`, enabled rules with absent values fail safely, and disabled allowlist rules are `not_applicable`.
- Denied, unavailable, rate-limited, partial, incomplete, stale, and missing source states remain distinguishable.
- Intent validation rejects every zero decimal form, excessive precision/magnitude, oversized identifiers, and oversized request bodies.
- Policy schemas validate pairs, sides, order types, quantity/notional bounds, evidence settings, and fallback; server APIs use Zod and updates increment policy versions.
- `POST /api/checks` evaluates server-side against the owner's policy and creates the run itself; caller-authored results are not accepted. Runs persist intent, policy version, and applied fallback.
- Check anonymous state uses `sessionStorage`, preserves input/results across retry, disables duplicate submission, carries request IDs, and ignores stale responses.
- Policy and Run UIs include complete guided rule values, Rule Sheet listing, run search/filter/detail, and deletion error recovery.
- Integrate includes an executable non-executing API test and explicit revocation feedback.
- Evidence responses preserve source reference, attribution, source time, and pair-registry context. Sample evidence remains isolated; account and agent paths do not silently substitute it.
- Centaur adapter follows pagination and distinguishes missing, unavailable, denied, rate-limited, partial, and incomplete states. Unavailable live requests use configured fallback and return 503.
- Hero image uses the supplied asset without crop, gradient, or recolor; it is contained with reserved aspect ratio and flat fallback. Logo and favicon are unchanged.
- Gate Trace is one-pass and event-driven with a reduced-motion static equivalent.
- Production authentication fails closed if `BETTER_AUTH_SECRET` is absent.
- A fresh serverless instance now bootstraps the Better Auth schema on boot (`app/lib/auth-schema.server.ts`), so account APIs return `401` instead of failing with `SchemaMismatchError` on a brand-new database.
- Action-only API routes (`/api/checks`, `/api/checks/sample`, `/api/checks/live`, `/api/v1/evaluate`, `/api/account`) answer `GET` with `405` and an `Allow` header instead of a router failure.
- `/favicon.ico` resolves using a byte-identical copy of the supplied favicon, removing the browser 404.
- `npm start` now resolves the Vercel-preset nested server build, loads `.env` automatically, and serves the app without manual environment setup.
- Production account authentication now uses Privy for Google and email sign-in. `PRIVY_APP_ID` and `PRIVY_APP_SECRET` are configured in Vercel production; the browser exchanges a Privy access token at the same-origin `/auth/privy` endpoint, the server verifies the token with the Privy SDK, and only then issues Sentry's HttpOnly signed session cookie. The exchange is method/content-type/size guarded and protected against cross-origin session fixation. Better Auth remains mounted as a fallback path.
- The Centaur adapter implements the verified v2 contract (`x-api-key`, documented envelopes, cursor pagination, typed failure states) instead of the previously invented `/v1/evidence` endpoint. Evidence is read from trade events and hydrated through source messages for attribution; raw source text is never persisted.
- Durable persistence is wired: hosted Postgres via `DATABASE_URL` with an owner-scoped repository, idempotent migrations, transactional account deletion, and Better Auth backed by the same database.
- The CoinGecko pair-candidate importer is complete: documented auth headers and base URLs, every documented error code classified, transient-only retry, `order=base_target` pagination under a page cap, a projection that discards price/volume/logo/raw payload, 24-hour candidate expiry, and an authenticated review route. It reads only the exchanges named in `COINGECKO_APPROVED_EXCHANGES` — an empty allowlist means the provider is never called — and it reads pages sequentially for each approved exchange under a 50-page-per-exchange cap and reports a truthful truncated state if that cap is reached. Candidates are stored through the repository, so approvals persist in Postgres and are removed when the account is deleted.
- Anonymous assessments now populate a session-only run ledger that `/runs` lists and can delete without a server call.
- The policy screen collects every enabled rule value, lists the configured values in the Rule Sheet, and can load an existing policy for editing, saving a new version.
- The Integrate non-executing test now runs end to end against a selected owned policy and reports the verdict and per-check outcomes.
- All four core `.md` documents were updated with the verified Centaur, CoinGecko and persistence contracts and the implemented behaviour.
- The five parallel frontend remediation passes were integrated and their cross-agent conflicts were resolved. The live-access gate had been implemented twice with different environment variable names (`CENTAUR_ACCESS_CONFIRMED`/`CENTAUR_LICENCE_CONFIRMED`/`CENTAUR_TERMS_CONFIRMED` on the landing page, `CENTAUR_ACCESS_TERMS_CONFIRMED` in the Check API) and the Sources ledger was not gated at all. All three surfaces now resolve access through the single shared gate in `app/lib/centaur-access.ts`, so the landing page, the Check live endpoint and the Sources evidence ledger always agree.
- The root route had no loader, so `LegalLinks` could never receive the operator configuration and the legal footer links could never appear even once the legal facts were supplied. The root loader now exposes the publication state and ships the legal values to the client only after publication is allowed.
- The Runs detail rendered evidence markup, but the anonymous session ledger never stored the evidence, so the detail could only ever show placeholders. The session run now persists the evidence references, pair-registry provenance, freshness and explanation state, and the detail renders them through the shared `RunEvidence` component.
- Three adversarial verification passes were run. The second audit found 22 TRUE / 8 PARTIAL / 2 FALSE on the original 32 gaps plus 18 new gaps (NG-01..NG-18), all of which are now closed and verified. The third audit agent failed in a model repetition loop, so the adversarial verification was completed directly as executable break-attempt tests rather than as a narrative: `app/routes/adversarial-boundaries.test.ts` (7 checks) and `app/lib/deletion-consistency.test.ts` (4 checks). Each attempt to defeat a boundary failed, except for two bugs in the tests themselves, which were fixed.
- A full specification-conformance audit was run against the four specifications, README.md and the implementation: 74 findings, 59 stale-document statements and 15 code deviations from the specification (`.research/spec-conformance.md`). The stale-document statements were corrected, the current-state claims in README.md were rewritten, and a dated access-confirmation note was added to all four specifications without altering the conditional rules the operator originally wrote. A test (`app/lib/docs-agreement.test.ts`) now asserts that the documents and the code cannot silently drift apart again.
- The code deviations found by that audit are being fixed. Completed here: the approved pair registry is now consulted by the pair allowlist check (it was defined but never used), a published privacy notice or terms document now renders instead of emitting raw JSON, the root loader no longer ships the legal values to the browser, and the footer links on the per-notice publication state.
- `npm test`: PASS — 88 files, 340 tests (fresh verification on 2026-12-17; Vitest 5.1.2).
- Durable persistence now targets **Supabase Postgres** (operator decision, 2026-12-14) rather than Neon. The connection resolver detects a Supabase host, caps the pool at one connection for the transaction pooler, disables server-side prepared statements for PgBouncer transaction mode, and always enables SSL. The migration runner uses the session-mode URL and refuses to run DDL through port 6543.
- The Centaur page budget was raised from 5 to 25 cursor pages (25 of the documented 1000 hourly requests, up to 5000 events per read). A read that reaches the cap still reports the truthful `partial` state. Pagination is now resilient: a provider failure part-way through keeps the pages already collected and reports `partial`/`incomplete` instead of discarding the whole read, while denied, rate-limited and invalid-request failures still surface so a configuration problem is never hidden. Source-message hydration is batched (100 ids per request): a large feed produces thousands of opaque message ids, and a single comma-separated query would exceed the request-line limit and fail the whole read.
- The Sources page now performs a real bounded server-side Centaur read and renders the truthful live state, observation time and attributed-reference count instead of static copy, so live-mode configuration is verifiable from the public UI. No source text and no provider credential are sent to the client.
- Added authenticated `GET /api/evidence/:reference`, account deletion, run provenance, D1-compatible persistence changes, and a working ESLint configuration.
- Added explicit behavior tests and `SPEC_AUDIT.md`.

## Verification

- Fresh verification on 2026-12-17: `npm test` PASS — 88 files, 340 tests; `npm run typecheck`, `npm run lint`, and `npm run build` PASS.
- `npm run typecheck`: PASS.
- `npm run build`: PASS (Vercel React Router client and SSR artifacts).
- `npm run lint`: PASS (`eslint . --max-warnings=0`).
- `git diff --check`: PASS.
- `npm install`: PASS; npm reports 3 moderate dependency advisories for review.
- Production (https://sentry-ten-gold.vercel.app): `/`, `/check`, `/runs`, `/policies`, `/sources`, `/integrate`, `/privacy`, `/terms`, and `/api/health` render; the privacy and terms notices are published with the configured operator identity, contact, processor list, transfer locations, effective date and governing law; protected APIs remain owner-scoped.

## External gates and explicitly incomplete items

- **ENABLED:** Privy Google and email authentication is configured in production. Direct Better Auth Google OAuth remains optional and is not required by the deployed sign-in flow.
- **ENABLED:** Centaur live mode has the production credential, confirmed permission/terms and `CENTAUR_LIVE_ENABLED=true`; the shared runtime gate remains enforced.
- **BLOCKED:** Cloudflare D1 production use requires `DB`, `D1_DATABASE_ID`, migration execution, and a Cloudflare account. D1-compatible repository boundaries are implemented, but the Vercel build remains the verified runtime.
- **ENABLED:** Durable account persistence uses the operator's Supabase Postgres database and the schema is applied at boot. D1 remains a portable boundary for a future Workers deployment.
- **BLOCKED:** CoinGecko importer requires written registry-use approval, a Pro key, and `COINGECKO_IMPORTER_ENABLED=true`.
- **BLOCKED:** Production auth requires `BETTER_AUTH_SECRET`; credential issuance requires `AGENT_CREDENTIAL_PEPPER`.
- **ENABLED:** Production privacy and terms publication is live with the operator's configured legal name, email address/contact, processors, transfer locations, effective date and governing law.
- **BLOCKED:** Backup expiry/legal retention verification requires provider and legal review.
- **NOT DONE:** Formal WCAG 2.2 AA audit and complete external browser/device matrix were not performed in this pass.

See `SPEC_AUDIT.md` for requirement-by-requirement PASS/PARTIAL/BLOCKED/NOT DONE status.