# Implementation audit

Status: **PARTIAL — audited implementation fixes pass all local gates; live credentials/permissions and durable production persistence remain externally blocked**.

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
- Added authenticated `GET /api/evidence/:reference`, account deletion, run provenance, D1-compatible persistence changes, and a working ESLint configuration.
- Added explicit behavior tests and `SPEC_AUDIT.md`.

## Verification

- `npm test`: PASS — 27 files, 71 tests.
- `npm run typecheck`: PASS.
- `npm run build`: PASS (Vercel React Router client and SSR artifacts).
- `npm run lint`: PASS (`eslint . --max-warnings=0`).
- `git diff --check`: PASS.
- `npm install`: PASS; npm reports 3 moderate dependency advisories for review.
- Production (https://sentry-ten-gold.vercel.app): `/`, `/check`, `/runs`, `/policies`, `/sources`, `/integrate`, `/privacy`, `/terms`, `/api/health` render; `/api/policies`, `/api/runs`, `/api/evidence/:ref` return `401`; `/api/checks` returns `405`; `POST /api/checks/sample` returns `200` with a verdict; `POST /api/checks/live` returns `503` with an unavailable-evidence HOLD, as designed without partner credentials.

## External gates and explicitly incomplete items

- **BLOCKED:** Google OAuth requires `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and callback registration.
- **BLOCKED:** Centaur live mode requires an approved key, written permission/terms, and `CENTAUR_LIVE_ENABLED=true`.
- **BLOCKED:** Cloudflare D1 production use requires `DB`, `D1_DATABASE_ID`, migration execution, and a Cloudflare account. D1-compatible repository boundaries are implemented, but the Vercel build remains the verified runtime.
- **BLOCKED:** Durable account persistence on Vercel requires a hosted database and acceptance of provider terms. The current local repository is process-local; D1 is ready for Cloudflare when configured.
- **BLOCKED:** CoinGecko importer requires written registry-use approval, a Pro key, and `COINGECKO_IMPORTER_ENABLED=true`.
- **BLOCKED:** Production auth requires `BETTER_AUTH_SECRET`; credential issuance requires `AGENT_CREDENTIAL_PEPPER`.
- **BLOCKED:** Production privacy publication requires the operator legal name, address, and privacy contact.
- **BLOCKED:** Backup expiry/legal retention verification requires provider and legal review.
- **NOT DONE:** Formal WCAG 2.2 AA audit and complete external browser/device matrix were not performed in this pass.

See `SPEC_AUDIT.md` for requirement-by-requirement PASS/PARTIAL/BLOCKED/NOT DONE status.