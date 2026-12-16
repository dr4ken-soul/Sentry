# Explicit specification audit

Status: **PARTIAL** — implementation fixes pass local gates and the public production deployment. Privy authentication, Supabase persistence, legal publication and live Centaur evidence are enabled; optional CoinGecko commercial activation, D1 portability and formal external legal/browser audits remain external gates.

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
| Privy authentication route resolves | PASS | `app/routes/auth.privy.ts`; static `/auth/privy` is registered before the Better Auth `auth/*` splat and the exchange is same-origin, method, content-type and size guarded |
| Google and email sign-in starts the Privy flow | PASS | `app/components/GoogleSignIn.tsx`, `app/lib/privy-auth-flow.ts`; `privy.login()` opens the modal and `PrivyBridge` observes asynchronous completion, exchanges the verified access token and reloads once without a reload loop |
| Centaur v2 feed contract implemented | PASS locally | `app/lib/centaur-client.ts`, `app/lib/centaur.ts`; x-api-key auth, cursor pagination, typed failure states |
| Sources page reports the real provider state | PASS | `app/routes/sources.tsx`, `app/routes/sources-view.ts`; one bounded server-side read renders the live state, observation time and attributed-reference count — no source text, no key |
| Durable Postgres persistence wired | PASS locally (needs `DATABASE_URL`) | `app/lib/postgres-repository.ts`, `app/lib/migrations.ts`, `app/lib/database-url.ts`, `app/lib/auth-postgres.server.ts` |
| Supabase connection mode handled | PASS | `app/lib/database-url.test.ts`; transaction pooler (6543) → pool size 1 + no prepared statements + SSL; session URL (5432) used for migrations; `npm run db:migrate` refuses the transaction pooler |
| Centaur page budget raised to 25 pages | PASS | `app/lib/centaur-budget.test.ts`; `DEFAULT_MAX_PAGES = 25` = 25 of the documented 1000 hourly requests |
| Centaur pagination survives a mid-read failure | PASS | `app/lib/centaur-resilience.test.ts`; pages already read are kept and reported as `partial`/`incomplete`; denied, rate-limited and invalid-request failures still surface |
| Centaur source-message hydration is batched | PASS | `app/lib/centaur-hydration.test.ts`; message ids are requested in batches of 100 so a large feed cannot exceed the request-line limit |
| Single shared live-access gate | PASS | `app/lib/centaur-access.test.ts`; the landing live branch, `POST /api/checks/live` and the Sources evidence ledger all resolve access through `app/lib/centaur-access.ts`, so they cannot disagree |
| Legal documents are published only when the operator facts exist | PASS | `app/routes/legal-routes.test.ts`, `app/components/LegalLinks.tsx`; each route remains gated, and production facts now publish both notices with resolving footer links |
| Runs detail carries the stored evidence | PASS | `app/lib/session-runs-evidence.test.ts`; evidence references, pair-registry provenance, freshness and explanation state are persisted with the session run and rendered through the shared `app/components/RunEvidence.tsx` |
| Landing interactive forms run end to end | PASS | `app/components/landing/landing-action.test.ts`; both forms send `policyId` and a behavioural test asserts HTTP 200 and a deterministic verdict |
| One shared live-access gate on EVERY live-capable route | PASS | `app/routes/server-audit-gaps.test.ts`; `/api/checks`, `/api/v1/evaluate` and `/api/evidence/:reference` are gated like `/api/checks/live`, and a negative test proves no live provider call happens without the terms/legal facts |
| Live results report the approved registry, never the sample fixture | PASS | `app/lib/evaluator.ts` `resolveApprovedPairRegistry()`; live/account/agent evaluation fails closed with 503 without `SENTRY_PAIR_REGISTRY_*` |
| Independent explanation path | PASS | `app/routes/api.explain.ts`; returns only `{ status, text? }`, never a verdict, and never re-runs the evaluation |
| Save run persists the reviewed result | PASS | `app/routes/server-audit-gaps.test.ts`; the assessment returns `pendingRunId` and `POST /api/runs/:id/save` promotes that exact result, rejecting another owner |
| Legal notices publish only with every required fact | PASS | `app/routes/legal-routes.test.ts`; the routes are registered so a published link resolves, and each loader returns 404 until its own facts are supplied |
| Policies guided builder is a real three-step flow | PASS | `app/routes/policies-wizard.test.tsx`; `policyWizardReducer` drives Step 1 of 3 -> 2 -> 3 with next/back controls |
| Runs detail is a distinct URL | PASS | `app/routes/runs-detail.test.tsx`; `/runs/:runId` renders the verdict and evidence and returns to the filtered list |
| Sources is scoped and distinguishes event/message/position/trade-view identity | PASS | `app/lib/centaur-typed-references.test.ts`, `app/routes/sources-context.test.ts` |
| Adversarial boundary checks | PASS | `app/routes/adversarial-boundaries.test.ts`; no route that reads live evidence may skip the shared gate, the sample path still works with live mode off and no approved registry, an unauthenticated caller cannot save a pending run, a client-authored result is ignored by save, and the explanation endpoint never returns a verdict |
| Account deletion agrees across every repository | PASS | `app/lib/deletion-consistency.test.ts`; Postgres, D1 and in-memory all remove runs, policies, agents and pair candidates, and the owner id stays parameterised |
| Durable Postgres schema is complete | PASS | `app/lib/postgres-schema-completeness.test.ts`; every table the repository writes to is created, including `pair_candidate_imports`, which was missing from the Postgres migration |
| The schema is applied by the deployed app itself | PASS | `app/lib/schema-bootstrap.server.ts`; the boot applies the idempotent migrations once per cold start using the session-mode URL, because the Vercel CLI deliberately refuses to read secret values |
| The health endpoint reports the real database state | PASS | `app/routes/api.health.ts`; it reports the durable database actually in use, its provider and the schema bootstrap state, instead of the unused D1 `DB` variable |
| The live gate and the legal-notice gate are separate | PASS | `app/lib/live-access-gate.test.ts`; live evidence needs only the credential, enablement and access/licence/terms confirmation, while the operator legal identity gates only the publication of the notices |
| The approved pair registry is a real maintained artifact | PASS | `app/lib/approved-pair-registry.ts` holds the curated pairs, version and review timestamp; the environment may override the provenance, and an unapproved status makes live evaluation fail closed |
| The documents and the code agree | PASS | `app/lib/docs-agreement.test.ts`; no core document claims live evidence is unavailable, names Neon as the production database, describes a manual migration step, or describes a live gate the code does not implement, and the confirmed-access date is recorded in all four |
| The approved registry is consulted by the pair check | PASS | `app/lib/approved-registry-check.test.ts`; a pair the owner's policy allows but the maintained registry does not carry is rejected |
| A published notice renders as a document | PASS | `app/components/legal-publication.test.tsx`; the loaders return data on publication so the notice renders, and a 404 while unpublished |
| The legal values never reach the browser un-published | PASS | `app/components/legal-publication.test.tsx`; the root loader exposes only the per-notice publication states, and the footer links on the publication state |
| Required motion system present | PASS | `app/styles/app.css.test.ts`; 120ms shared transition, 160ms base transition and a 120ms route-opacity transition with focus moved to the new route heading, all disabled under `prefers-reduced-motion` |

## FRONTEND_SPEC gap closure (verified 2026-12-15)

A strict line-by-line audit of `FRONTEND_SPEC.md` against the shipped frontend found 32 gaps (10 BLOCKER, 17 MAJOR, 5 MINOR). The full report is in `.research/frontend-audit.md`. All 32 are now closed and each closure was verified against the shipped source:

| # | Gap | Severity | Closed by |
|---|---|---|---|
| 1 | Landing had no separate LIVE CENTAUR branch | BLOCKER | `app/routes/home.tsx`, `app/components/landing/live-state.ts` — server-gated branch that reports the truthful unavailable/fallback state and never fabricates a live verdict |
| 2 | Landing reading order collapsed into one panel | MAJOR | `app/routes/home.tsx` — distinct ordered sections: hero, branches, provenance, gate sequence, advisory boundary, closing CTA |
| 3 | Desktop Gate Rail was a horizontal header | BLOCKER | `app/styles/app.css` — persistent 240px vertical spine at >=1024px; mobile keeps the compact strip |
| 4 | Active nav changed colour only | MAJOR | `app/styles/app.css` — `font-weight:800` plus a connected rule |
| 5 | Check had no policy selection | BLOCKER | `app/routes/check.tsx`, `app/routes/api.checks.sample.ts`, `app/routes/api.checks.live.ts` — `policyId` required and owner-scoped |
| 6 | Live endpoint had no access/licence/terms gate | BLOCKER | `app/lib/centaur-access.ts` — one shared gate used by every surface |
| 7 | Result omitted evidence, provenance and explanation | BLOCKER | `app/routes/check.tsx` — Evidence, Pair registry, Freshness and Explanation sections |
| 8 | Explanation failure cleared the deterministic result | MAJOR | `app/routes/check.tsx` — the result is never cleared before a request; explanation state is independent |
| 9 | No Save run action or onboarding handoff | BLOCKER | `app/routes/check.tsx` — Save run, why authentication is needed, and a server-validated resume |
| 10 | Runs detail was not URL-addressable | MAJOR | `app/routes/runs.tsx` — `?run=`, `?q=`, `?verdict=` with restored filters and scroll position |
| 11 | Runs detail omitted evidence | MAJOR | `app/lib/session-runs.ts`, `app/components/RunEvidence.tsx` — evidence, provenance, freshness and explanation persisted and rendered |
| 12 | Policies could not start onboarding | BLOCKER | `app/routes/policies.tsx` — Privy Google/email sign-in at the 401 with the draft retained and the save resumed |
| 13 | Policy edits were not marked unsaved | MAJOR | `app/routes/policies.tsx` — dirty marker and Cancel restores the saved policy |
| 14 | Policies had no guided builder or contextual rule editing | MAJOR | `app/routes/policies.tsx` — 3-step guided builder and selectable Rule Sheet rows with in-context controls |
| 15 | Sources was a status page, not an evidence ledger | BLOCKER | `app/routes/sources.tsx` — list/detail ledger with `?source=`, sanitized content, attribution and original links |
| 16 | Sources omitted registry and candidate provenance | MAJOR | `app/routes/sources.tsx` — separate CONFIGURATION and CANDIDATE SOURCE sections |
| 17 | Integrate steps did not follow the spec order | MAJOR | `app/routes/integrate.tsx` — boundary, onboarding, agent, credential, example, test, revoke |
| 18 | No credential copy action or secure-storage warning | BLOCKER | `app/routes/integrate.tsx`, `app/components/integrate/integration-helpers.ts` |
| 19 | Request example was not the real schema | MAJOR | `app/routes/integrate.tsx` — `buildAgentRequestBody()` against the real contract |
| 20 | Credential input missing; guidance was wrong | MAJOR | `app/routes/integrate.tsx` — in-memory credential input and corrected guidance links |
| 21 | No skip link | MAJOR | `app/components/AppShell.tsx` |
| 22 | No route focus management | MAJOR | `app/components/AppShell.tsx` — focus moves to the new route heading, no focus trap |
| 23 | Verdict relied on colour alone | MAJOR | `app/components/Verdict.tsx`, `app/styles/app.css` — circle, diamond and double-border square cues |
| 24 | Design tokens drifted from the spec | MAJOR | `app/styles/app.css` — exact §4 token names and values |
| 25 | Button recipe wrong | MINOR | `app/styles/app.css` — `font:600 14px/1.2 var(--font-sans)` |
| 26 | Status chip recipe wrong | MINOR | `app/styles/app.css` — exact §4 chip recipe |
| 27 | Data values did not wrap | MINOR | `app/styles/app.css` — `overflow-wrap:anywhere` |
| 28 | Responsive gutters were 16px everywhere | MAJOR | `app/styles/app.css` — 16/20/24/32px at the 480px and 768px boundaries |
| 29 | The required motion system was absent | MAJOR | `app/styles/app.css` — 120ms shared transition, 160ms base transition, 120ms route-opacity transition, all disabled under `prefers-reduced-motion` |
| 30 | Privacy/terms published before the legal facts exist | BLOCKER | `app/routes.ts`, `app/components/LegalLinks.tsx`, `app/root.tsx` — unregistered until publication is allowed |
| 31 | The full advisory disclosure was missing | MAJOR | `app/components/AppShell.tsx`, `app/routes/home.tsx` — exact §2 wording in the footer and on the landing page |
| 32 | The live gate was implemented twice with different names and the Sources ledger was not gated | BLOCKER (integration) | `app/lib/centaur-access.ts` — one shared gate; the landing page, the Check live endpoint and the Sources ledger cannot disagree |

### Motion determination

The specification **requires** restrained motion rather than forbidding it (§1 Gate 6, §7). Before this pass the stylesheet contained exactly one keyframe (`gate-trace-once`), one transform (pressed-button `translateY(1px)`) and **zero ordinary transitions**, so the required 120ms shared transition, 160ms base transition and 120ms route-opacity transition were absent. All three are now present, the Gate Trace remains one-pass and event-driven, and `prefers-reduced-motion` reduces every transition and animation to a static state.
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
| Privy production login | ENABLED | `PRIVY_APP_ID` and `PRIVY_APP_SECRET` are configured in Vercel production; Google and email are enabled in Privy and the allowed production origin is registered |
| Centaur live partner response | ENABLED | Full v2 contract implemented and locally tested; the production credential, confirmed permission/terms and `CENTAUR_LIVE_ENABLED=true` satisfy the shared gate |
| Durable Vercel account persistence | ENABLED | Supabase Postgres is connected; `DATABASE_URL` (pooled) activates the Postgres repository and Postgres-backed Better Auth; `DATABASE_URL_UNPOOLED` is used for migrations |
| Cloudflare D1 production deployment | BLOCKED | Requires `DB`, `D1_DATABASE_ID`, migration execution and Cloudflare account |
| CoinGecko importer | IMPLEMENTED, Demo key verified; commercial activation gated | Production probe confirms the configured key works on the Demo API and not Pro. The importer remains disabled until `COINGECKO_IMPORTER_ENABLED=true` and `COINGECKO_TERMS_ACCEPTED=true`; `COINGECKO_PRO=false` and the bounded approved exchange list are configured |
| Production privacy publication | ENABLED | Operator identity/contact, processors, transfer locations, effective date and governing law are configured in Vercel production; `/privacy` and `/terms` are published |
| Backups expire within 30 days / legal retention verification | BLOCKED | Requires provider and legal verification |
| WCAG 2.2 AA, browser/mobile matrix | NOT DONE | No approved external audit tooling/environment supplied in this pass |

No integration places, routes, or holds funds/assets.