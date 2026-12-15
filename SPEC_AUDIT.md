# Explicit specification audit

Status: **PARTIAL** — implementation fixes pass local gates and the public production deployment; production credentials, permissions, legal publication, durable Vercel persistence, and live partner data remain externally blocked.

| Requirement | Status | Evidence |
|---|---|---|
| BLOCK/HOLD/ALLOW evidence fallback semantics | PASS | `app/lib/evaluator-audit.test.ts`, `app/lib/evaluator-fallback.test.ts` |
| Enabled rules without values fail safely; disabled rules not applicable | PASS | `app/lib/evaluator-audit.test.ts`, `app/lib/policy-audit.test.ts` |
| Denied/unavailable freshness distinction | PASS | `app/lib/evaluator-audit.test.ts` |
| Zero decimal, precision, magnitude, string/body bounds | PASS | `app/lib/validation-audit.test.ts`, `app/lib/validation.ts` |
| Complete policy schema and server Zod validation | PASS | `app/lib/policy-audit.test.ts`, `app/routes/api.policies.ts` |
| Policy update/version increment | PASS | `app/lib/policy-version.test.ts`, `app/routes/api.policies.$id.ts` |
| Guided policy creation and Rule Sheet values | PASS | `app/routes/policies.tsx` |
| Account evaluation server-owned result/run | PASS | `app/routes/api.checks.ts`, `app/routes/api.checks-audit.test.ts` |
| Intent/policy version/fallback provenance | PASS | `app/lib/run-provenance.test.ts`, `app/lib/persistence.ts` |
| Evidence references/attribution/sourceAt preserved | PASS | `app/lib/evaluator-audit.test.ts`, `app/lib/centaur.ts` |
| Sample/agent paths isolated; agent never uses sample | PASS | `app/routes/integration-audit.test.ts`, `app/routes/api.v1.evaluate.ts` |
| Centaur pagination and truthful live states | PASS locally | `app/lib/centaur-audit.test.ts`; real access BLOCKED by credentials/permission |
| Live unavailable uses configured fallback | PASS | `app/routes/api.checks.live.ts`, `app/routes/api.v1.evaluate.ts` |
| Anonymous sessionStorage, preserved input, duplicate/stale guards | PASS | `app/routes/ui-audit.test.ts`, `app/routes/check.tsx` |
| Runs list/detail/search/filter/delete recovery | PASS | `app/routes/runs.tsx` |
| Integrate executable non-executing test/revoke feedback | PASS locally | `app/routes/integrate.tsx`; credentialed test BLOCKED without issued account credential |
| Sources truthful states/attribution | PASS | `app/routes/sources.tsx`, `app/lib/centaur.ts` |
| Hero asset unmodified/contain/flat fallback | PASS | `app/styles/app.css.test.ts`, `app/routes/ui-audit.test.ts` |
| Gate Trace one-pass/reduced-motion equivalent | PASS | `app/routes/ui-audit.test.ts`, `app/styles/app.css` |
| Production auth fails closed without secret | PASS | `app/lib/auth-secret-audit.test.ts`, `app/lib/auth-secret.ts` |
| On-demand evidence reference route | PASS | `app/routes/api.evidence.$reference.ts` |
| Account deletion removes linked records | PASS | `app/lib/account-deletion.test.ts`, `app/lib/persistence.ts` |
| Working lint command | PASS | `eslint.config.js`, `npm run lint` |
| D1-compatible repository and runtime-neutral boundaries | PASS | `app/lib/persistence.ts`, `app/lib/d1-repository.test.ts` |
| Vercel React Router build remains working | PASS locally | `npm run build` |
| Google OAuth route path resolves (no 404) | PASS | `app/lib/auth-route.test.ts`; Better Auth `basePath=/auth` matches the mounted `auth/*` route |
| Google sign-in starts the OAuth flow | PASS | `app/components/GoogleSignIn.tsx`; Better Auth social sign-in is a POST to `/auth/sign-in/social` with `provider` and `callbackURL` in the body, and the returned authorize URL points at `accounts.google.com` with redirect URI `<origin>/auth/callback/google`. Verified with a stub Google client against a live local server |
| Centaur v2 feed contract implemented | PASS locally | `app/lib/centaur-client.ts`, `app/lib/centaur.ts`; x-api-key auth, cursor pagination, typed failure states |
| Sources page reports the real provider state | PASS | `app/routes/sources.tsx`, `app/routes/sources-view.ts`; one bounded server-side read renders the live state, observation time and attributed-reference count — no source text, no key |
| Durable Postgres persistence wired | PASS locally (needs `DATABASE_URL`) | `app/lib/postgres-repository.ts`, `app/lib/migrations.ts`, `app/lib/database-url.ts`, `app/lib/auth-postgres.server.ts` |
| Supabase connection mode handled | PASS | `app/lib/database-url.test.ts`; transaction pooler (6543) → pool size 1 + no prepared statements + SSL; session URL (5432) used for migrations; `npm run db:migrate` refuses the transaction pooler |
| Centaur page budget raised to 25 pages | PASS | `app/lib/centaur-budget.test.ts`; `DEFAULT_MAX_PAGES = 25` = 25 of the documented 1000 hourly requests |
| Centaur pagination survives a mid-read failure | PASS | `app/lib/centaur-resilience.test.ts`; pages already read are kept and reported as `partial`/`incomplete`; denied, rate-limited and invalid-request failures still surface |
| Centaur source-message hydration is batched | PASS | `app/lib/centaur-hydration.test.ts`; message ids are requested in batches of 100 so a large feed cannot exceed the request-line limit |
| Single shared live-access gate | PASS | `app/lib/centaur-access.test.ts`; the landing live branch, `POST /api/checks/live` and the Sources evidence ledger all resolve access through `app/lib/centaur-access.ts`, so they cannot disagree |
| Legal documents are unpublished until the operator facts exist | PASS | `app/routes/legal-routes.test.ts`, `app/components/LegalLinks.tsx`; the routes are unregistered, the footer renders no links, and the modules state they are unpublished working drafts |
| Runs detail carries the stored evidence | PASS | `app/lib/session-runs-evidence.test.ts`; evidence references, pair-registry provenance, freshness and explanation state are persisted with the session run and rendered through the shared `app/components/RunEvidence.tsx` |
| Required motion system present | PASS | `app/styles/app.css.test.ts`; 120ms shared transition, 160ms base transition and a 120ms route-opacity transition with focus moved to the new route heading, all disabled under `prefers-reduced-motion` |
| CoinGecko pair-candidate importer | PASS locally (needs key + terms flag) | `app/lib/coingecko-client.ts`, `app/lib/pair-registry.ts`, `app/lib/pair-importer.ts`, `app/routes/api.pair-candidates.ts` |
| Importer reads only approved exchanges, every page | PASS | `app/lib/pair-importer.test.ts`; explicit `COINGECKO_APPROVED_EXCHANGES` allowlist, empty list means no provider call, cursor-free page loop with a 50-page cap |
| Importer candidates persist durably and are owner-scoped | PASS | `app/lib/pair-candidate-storage.test.ts`; `repository.upsertPairCandidate` / `listPairCandidates` / `reviewPairCandidate` / `prunePairCandidates` in both the in-memory and Postgres repositories, and account deletion removes them |
| Anonymous session run ledger | PASS | `app/lib/session-runs.ts`; appended on each completed check, listed and deletable in `/runs` |
| Policy edit + Rule Sheet values | PASS | `app/routes/policies.tsx`; `PUT /api/policies/:id` wired, version increments |
| Integrate non-executing test executable | PASS | `app/routes/integrate.tsx`; sends `mode=agent`, credential and a selected owned policy |
| `npm start` serves the built app with `.env` loaded | PASS | `scripts/start.mjs`, `scripts/start.test.ts`; verified boot on a fresh port |
| Fresh-instance auth schema bootstrap (no SchemaMismatchError) | PASS locally + production | `app/lib/auth-schema.server.ts`, `app/lib/auth-schema.test.ts`; production `/api/policies`, `/api/runs`, `/api/evidence/:ref` return 401 |
| Action-only API routes answer GET with 405 + Allow | PASS locally + production | `app/routes/api.method.test.ts`; production `/api/checks` returns 405 |
| `/favicon.ico` resolves without a 404 | PASS | `public/favicon.ico` (byte-identical copy of the supplied favicon) |
| Production auth secret configured | PASS | `BETTER_AUTH_SECRET` set in Vercel production env; `/api/health` reports `betterAuth: true` |
| Google OAuth production login | BLOCKED on credentials only | Application side complete and verified. Requires `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and a Google OAuth client with redirect URI `<origin>/auth/callback/google` |
| Centaur live partner response | BLOCKED on permission only | Full v2 contract implemented and locally tested. Requires `CENTAUR_API_KEY`, written permission/Order Form and `CENTAUR_LIVE_ENABLED=true` |
| Durable Vercel account persistence | IMPLEMENTED, needs `DATABASE_URL` | Neon Postgres via the Vercel Marketplace. `DATABASE_URL` (pooled) activates the Postgres repository and Postgres-backed Better Auth; `DATABASE_URL_UNPOOLED` is used for migrations |
| Cloudflare D1 production deployment | BLOCKED | Requires `DB`, `D1_DATABASE_ID`, migration execution and Cloudflare account |
| CoinGecko importer | IMPLEMENTED, needs key + terms flag | Full client, pagination, review queue and registry persistence implemented. Requires `COINGECKO_API_KEY`, `COINGECKO_IMPORTER_ENABLED=true`, `COINGECKO_TERMS_ACCEPTED=true`, and a paid plan with attribution for customer-facing use |
| Production privacy publication | BLOCKED | Requires operator legal name, address, and privacy contact |
| Backups expire within 30 days / legal retention verification | BLOCKED | Requires provider and legal verification |
| WCAG 2.2 AA, browser/mobile matrix | NOT DONE | No approved external audit tooling/environment supplied in this pass |

No integration places, routes, or holds funds/assets.