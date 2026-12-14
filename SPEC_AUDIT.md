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
| `npm start` serves the built app with `.env` loaded | PASS | `scripts/start.mjs`, `scripts/start.test.ts`; verified boot on a fresh port |
| Fresh-instance auth schema bootstrap (no SchemaMismatchError) | PASS locally + production | `app/lib/auth-schema.server.ts`, `app/lib/auth-schema.test.ts`; production `/api/policies`, `/api/runs`, `/api/evidence/:ref` return 401 |
| Action-only API routes answer GET with 405 + Allow | PASS locally + production | `app/routes/api.method.test.ts`; production `/api/checks` returns 405 |
| `/favicon.ico` resolves without a 404 | PASS | `public/favicon.ico` (byte-identical copy of the supplied favicon) |
| Production auth secret configured | PASS | `BETTER_AUTH_SECRET` set in Vercel production env; `/api/health` reports `betterAuth: true` |
| Google OAuth production login | BLOCKED | Requires `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, callback registration |
| Centaur live partner response | BLOCKED | Requires approved key, permission, and `CENTAUR_LIVE_ENABLED=true` |
| Durable Vercel account persistence | BLOCKED | Requires hosted durable DB selection/terms; local repository is process-local |
| Cloudflare D1 production deployment | BLOCKED | Requires `DB`, `D1_DATABASE_ID`, migration execution and Cloudflare account |
| CoinGecko importer | BLOCKED | Requires written registry-use approval, Pro key, and enable flag |
| Production privacy publication | BLOCKED | Requires operator legal name, address, and privacy contact |
| Backups expire within 30 days / legal retention verification | BLOCKED | Requires provider and legal verification |
| WCAG 2.2 AA, browser/mobile matrix | NOT DONE | No approved external audit tooling/environment supplied in this pass |

No integration places, routes, or holds funds/assets.