# Sentry specification conformance audit
> **Current-status note (2026-12-16):** This file is a dated research/audit record, not the live product-status source of truth. Production now uses Privy Google/email authentication, Supabase Postgres, published privacy/terms notices, and enabled live Centaur evidence. CoinGecko has a production API key, but its importer remains disabled until the operator separately records commercial-terms acceptance, enables the importer, and configures the approved exchange allowlist. See README.md, AUDIT.md, and SPEC_AUDIT.md for current status.


**Audit date:** 2026-12-16  
**Repository:** `/root/Sentry`  
**Scope:** `FRONTEND_SPEC.md`, `APP_BLUEPRINT.md`, `BUILD_GUIDE.md`, `CLAUDE.md`, `README.md`, and the implementation they govern.  
**Mode:** read-only except for this report. The working tree already contained uncommitted documentation/code changes before this audit; this audit did not edit them.

## Method and classification

- The four specifications are treated as the authority for **requirements**. The implementation is traced as the authority for **current behaviour**.
- Each discrepancy is classified as:
  - **DOC-STALE** — the document describes an obsolete current state or obsolete architecture.
  - **CODE-DEVIATION** — the document states a normative requirement and the implementation does not satisfy it.
- Portable Cloudflare/D1 boundaries are not themselves defects. A document is stale when it presents Cloudflare/Workers/D1 as the **current deployed target**, not when it explicitly identifies D1 as a retained portability boundary.
- A normative conditional such as “live mode is available only after access/licence/terms confirmation” remains correct. Only passages that assert that the condition is currently unmet, or that describe the pre-implementation state as current, are stale.
- Verification performed: all four specifications and `README.md` were read in full; shared live gate, landing/Check/Sources paths, evaluator, policy, persistence, auth, legal routes, agent API, and schema bootstrap were traced; `npm test -- --reporter=dot` passed (**76 files, 284 tests**).

## Summary

| Severity | Classification | Count |
|---|---|---:|
| BLOCKER | DOC-STALE | 0 |
| BLOCKER | CODE-DEVIATION | 0 |
| MAJOR | DOC-STALE | 36 |
| MAJOR | CODE-DEVIATION | 12 |
| MINOR | DOC-STALE | 23 |
| MINOR | CODE-DEVIATION | 3 |
| **Total** | **DOC-STALE** | **59** |
| **Total** | **CODE-DEVIATION** | **15** |

There are **74 findings**: **59 DOC-STALE** and **15 CODE-DEVIATION**. Three document contradictions are listed separately; their losing sides are already counted as DOC-STALE findings rather than counted twice.

## Summary table — stale documents

| ID | Severity | Classification | File:line | What it says | What it should say |
|---|---|---|---|---|---|
| FS-01 | MAJOR | DOC-STALE | `FRONTEND_SPEC.md:8` | The reviewed repository contains only assets and no application code. | Implementation, tests, migrations, and deployment now exist in this repository and on Vercel. |
| FS-02 | MAJOR | DOC-STALE | `FRONTEND_SPEC.md:23` | Gate 8 names Cloudflare Vite, Workers and D1; durable hosting remains gated. | Gate 8 should preserve the approved portability boundary, but state that production is Vercel React Router + Supabase Postgres and live Centaur is enabled. |
| FS-03 | MINOR | DOC-STALE | `FRONTEND_SPEC.md:333` | “React Router/Cloudflare Vite/Workers/D1” is the runtime/build/hosting row. | Identify Vercel React Router (Node serverless) as the deployed runtime/hosting and Cloudflare Workers/D1 as retained portability. |
| FS-04 | MINOR | DOC-STALE | `FRONTEND_SPEC.md:334` | Better Auth has an exact D1 setup to verify. | Better Auth uses the same Postgres database through its Postgres/Kysely dialect; D1 compatibility remains optional. |
| FS-05 | MAJOR | DOC-STALE | `FRONTEND_SPEC.md:368` | The shared live gate also requires the operator’s legal identity. | The live gate is credential + enablement + access/licence/terms only; legal identity gates publication of privacy/terms. |
| FS-06 | MAJOR | DOC-STALE | `FRONTEND_SPEC.md:368` | The three `SENTRY_PAIR_REGISTRY_*` environment variables are additionally required. | The maintained registry in `app/lib/approved-pair-registry.ts` is authoritative by default; environment variables override provenance/status when present. |
| FS-07 | MINOR | DOC-STALE | `FRONTEND_SPEC.md:388` | Cloudflare backup behavior must be verified before implementation/launch. | Verify the current Supabase backup/erasure behavior and legal constraints before publication; retain D1 deletion caveats only for the portable D1 boundary. |
| FS-08 | MAJOR | DOC-STALE | `FRONTEND_SPEC.md:394` | Keep actual Centaur requests/live activation disabled until partner confirmation. | Partner access/licence/terms are confirmed and live activation is enabled; keep only the shared three-variable gate and truthful unavailable behavior if a gate is later absent. |
| FS-09 | MAJOR | DOC-STALE | `FRONTEND_SPEC.md:398` | Keep real Centaur requests disabled until partner confirmation. | Live Centaur is enabled after the confirmed access/licence/terms condition; sample and live remain isolated. |
| FS-10 | MAJOR | DOC-STALE | `FRONTEND_SPEC.md:402` | Research record says there is no confirmed Sentry access/licence. | Timestamp this as historical research, then record that Sentry’s partner access and data-display terms were confirmed on 2026-12-15 and live evidence is enabled. |
| FS-11 | MINOR | DOC-STALE | `FRONTEND_SPEC.md:404` | Cloudflare guide research is pending before build. | Mark it as historical research; current deployment/operations are Vercel + Supabase. |
| AB-01 | MAJOR | DOC-STALE | `APP_BLUEPRINT.md:21` | Privy Google/email authentication is enabled in production. | Resolved: production now uses Privy Google/email authentication with server-side access-token verification; direct Better Auth Google OAuth remains optional. |
| AB-02 | MAJOR | DOC-STALE | `APP_BLUEPRINT.md:32-44` | System-boundary diagram presents Cloudflare Worker routes and D1 as the production stack. | Diagram the deployed Vercel React Router Node serverless + Supabase Postgres stack; annotate Workers/D1 as a retained portable boundary. |
| AB-03 | MAJOR | DOC-STALE | `APP_BLUEPRINT.md:72` | While access/display rights are unconfirmed, keep real API requests disabled. | Access/display rights are confirmed and live requests are enabled; the shared gate remains the activation rule. |
| AB-04 | MAJOR | DOC-STALE | `APP_BLUEPRINT.md:74` | Until permission exists, report live access as unavailable. | Permission is confirmed; live is available when the shared credential/enablement/confirmation gate is satisfied. |
| AB-05 | MINOR | DOC-STALE | `APP_BLUEPRINT.md:85` | Verify Cloudflare backup/restore behavior before implementation/production. | Verify Supabase backup/restore/erasure behavior before publication; D1 behavior applies only to the portable boundary. |
| AB-06 | MINOR | DOC-STALE | `APP_BLUEPRINT.md:184` | Store the CoinGecko key in a server-side Cloudflare secret. | Store it in a server-side Vercel environment secret (or a Worker secret in the portable deployment). |
| AB-07 | MAJOR | DOC-STALE | `APP_BLUEPRINT.md:336` | Policy configuration is owned by a D1 server record. | The deployed owner of record is Supabase Postgres; D1 remains an alternate repository boundary. |
| AB-08 | MAJOR | DOC-STALE | `APP_BLUEPRINT.md:340` | Policy configuration source of truth is D1. | Use “durable Postgres repository” as the deployed source of truth, with D1 compatibility noted separately. |
| AB-09 | MAJOR | DOC-STALE | `APP_BLUEPRINT.md:368` | Paragraph says the user reports no confirmed business/production access or display agreement and live must stay unavailable. | Mark this as the historical decision, and record the confirmed 2026-12-15 access/licence/terms condition and enabled live path. |
| AB-10 | MINOR | DOC-STALE | `APP_BLUEPRINT.md:371` | Cloudflare Free quotas are the production posture. | The deployed posture is Vercel/Supabase; Cloudflare quotas apply only to the portable Workers deployment. |
| AB-11 | MINOR | DOC-STALE | `APP_BLUEPRINT.md:391` | Proposed implementation uses D1 repositories/migrations. | Implemented production persistence is Postgres; D1 repository/migrations remain portable compatibility code. |
| AB-12 | MAJOR | DOC-STALE | `APP_BLUEPRINT.md:413` | Cloudflare Vite plugin/Wrangler is the build/deployment direction. | The shipped build uses the official Vercel React Router preset; Cloudflare support is optional portability. |
| AB-13 | MAJOR | DOC-STALE | `APP_BLUEPRINT.md:414` | Cloudflare Workers/D1 is the runtime and product-native persistence. | Vercel Node serverless + Supabase Postgres is the deployed runtime/persistence. |
| AB-14 | MINOR | DOC-STALE | `APP_BLUEPRINT.md:415` | Better Auth needs D1 adapter/setup review. | Better Auth uses Postgres/Kysely in production; D1 compatibility remains available. |
| AB-15 | MAJOR | DOC-STALE | `APP_BLUEPRINT.md:418` | Centaur is “Blocked/unconfirmed.” | Centaur access/licence/terms are confirmed and live evidence is enabled, subject to the shared runtime gate. |
| AB-16 | MINOR | DOC-STALE | `APP_BLUEPRINT.md:420` | Prepared D1 queries are the approved technical direction. | Use the deployed Postgres repository; retain D1 queries only as the portable boundary. |
| AB-17 | MINOR | DOC-STALE | `APP_BLUEPRINT.md:431` | Save-policy failure includes “D1 quota.” | Use durable-database quota/availability failure; mention D1 only in the portability path. |
| AB-18 | MINOR | DOC-STALE | `APP_BLUEPRINT.md:438` | Respect Workers CPU/request limits. | Respect Vercel function/database/provider limits; retain Workers limits for the portable deployment. |
| AB-19 | MAJOR | DOC-STALE | `APP_BLUEPRINT.md:444` | Keep live mode unavailable until Centaur confirmation. | Confirmation is satisfied and live mode is enabled behind the shared gate. |
| AB-20 | MAJOR | DOC-STALE | `APP_BLUEPRINT.md:446` | Initialize a Cloudflare Vite/Workers project. | Record the implemented Vercel React Router foundation; Cloudflare remains optional portability. |
| AB-21 | MAJOR | DOC-STALE | `APP_BLUEPRINT.md:447` | Implement D1 migrations and persistence. | Record implemented Postgres persistence plus retained D1-compatible migrations/boundary. |
| AB-22 | MAJOR | DOC-STALE | `APP_BLUEPRINT.md:448` | Implement D1 owner-scoped persistence. | Record implemented owner-scoped Postgres persistence (and D1 compatibility). |
| AB-23 | MAJOR | DOC-STALE | `APP_BLUEPRINT.md:450` | Implement the Centaur adapter only after permission confirmation. | The adapter is implemented and live activation is enabled after the confirmed condition. |
| BG-01 | MAJOR | DOC-STALE | `BUILD_GUIDE.md:5` | This is a plan only; no code, install, credential, or deployment exists. | The application, integrations, tests, and Vercel deployment now exist; the document retains its build/verification structure and current status notes. |
| BG-02 | MAJOR | DOC-STALE | `BUILD_GUIDE.md:12` | Keep actual Centaur requests and live activation disabled. | Live activation is enabled after confirmed access/licence/terms; keep the shared gate and mode isolation. |
| BG-03 | MAJOR | DOC-STALE | `BUILD_GUIDE.md:37` | Do not wait for Centaur; keep real requests/live activation disabled. | Centaur is confirmed and live is enabled; sample remains isolated. |
| BG-04 | MINOR | DOC-STALE | `BUILD_GUIDE.md:38` | Request written Centaur eligibility/display/retention/fee confirmation. | Record that this confirmation was obtained on 2026-12-15; future changes to use/display require renewed review. |
| BG-05 | MINOR | DOC-STALE | `BUILD_GUIDE.md:41` | Verify Cloudflare backup expiry/deletion. | Verify Supabase backup expiry/deletion for production; D1 caveats remain portability-only. |
| BG-06 | MINOR | DOC-STALE | `BUILD_GUIDE.md:45` | Re-fetch Cloudflare Vite/Workers/D1 docs before build. | Mark as historical pre-build research; current build uses Vercel React Router. |
| BG-07 | MINOR | DOC-STALE | `BUILD_GUIDE.md:47` | Confirm a Centaur Order Form/access scope before production. | Record the confirmed access/licence/terms scope before live use; retain evidence that display/retention permissions cover current use. |
| BG-08 | MINOR | DOC-STALE | `BUILD_GUIDE.md:48` | Verify Cloudflare Workers/D1 limits/build pricing. | Verify Vercel/Supabase/provider limits for production; retain Cloudflare limits for portability. |
| BG-09 | MAJOR | DOC-STALE | `BUILD_GUIDE.md:56` | Initialize a Cloudflare Vite project. | The shipped foundation uses Vercel React Router; Cloudflare support remains optional. |
| BG-10 | MINOR | DOC-STALE | `BUILD_GUIDE.md:59` | Do not connect Cloudflare at this milestone. | Historical milestone wording; current deployment uses Vercel. |
| BG-11 | MAJOR | DOC-STALE | `BUILD_GUIDE.md:65` | Configure Better Auth for Workers/D1. | Configure Better Auth against the same Postgres database via Kysely; retain D1 compatibility separately. |
| BG-12 | MAJOR | DOC-STALE | `BUILD_GUIDE.md:73-81` | Milestone 3 is D1 schema/persistence. | Mark as historical; production schema/persistence is Postgres and is applied idempotently at boot, with D1 compatibility retained. |
| BG-13 | MINOR | DOC-STALE | `BUILD_GUIDE.md:98` | Store CoinGecko key in a Cloudflare Worker secret. | Store it in a server-side Vercel secret for production. |
| BG-14 | MAJOR | DOC-STALE | `BUILD_GUIDE.md:108-110` | Build the Centaur adapter but keep real requests disabled pending access. | The adapter and live path are implemented; access/licence/terms are confirmed and live is enabled. |
| BG-15 | MAJOR | DOC-STALE | `BUILD_GUIDE.md:120` | Live activation evidence is still pending the external gate. | Live activation evidence is complete; retain the successful credential/scope/real-read verification record. |
| BG-16 | MAJOR | DOC-STALE | `BUILD_GUIDE.md:125` | Live path shows unavailable until Centaur permission is confirmed. | Live path is enabled behind the shared gate after confirmation. |
| BG-17 | MAJOR | DOC-STALE | `BUILD_GUIDE.md:158-160` | Configure Cloudflare secrets/bindings and deploy there. | Configure Vercel environment secrets and Supabase bindings; D1 remains optional portability. |
| BG-18 | MINOR | DOC-STALE | `BUILD_GUIDE.md:223` | Test Workers/D1 quota/timeouts. | Test Vercel/Supabase/provider limits for production; Workers/D1 limits are portability checks. |
| BG-19 | MAJOR | DOC-STALE | `BUILD_GUIDE.md:230` | Centaur permission/terms must be confirmed before live launch. | The condition is confirmed as of 2026-12-15 and live launch/evidence is enabled. |
| CL-01 | MAJOR | DOC-STALE | `CLAUDE.md:30` | Platform direction is Cloudflare Vite/Workers/D1 and live requests stay gated. | Production platform is Vercel React Router + Supabase Postgres; live Centaur is enabled after confirmed access/licence/terms; D1 remains portable. |
| CL-02 | MAJOR | DOC-STALE | `CLAUDE.md:36` | Keep external Centaur requests/live activation disabled. | Live activation is enabled after the confirmed condition; sample/live remain isolated. |
| CL-03 | MAJOR | DOC-STALE | `CLAUDE.md:38` | There is no confirmed production/business access or display agreement; do not request or activate live. | Access/licence/terms were confirmed on 2026-12-15 and live is enabled behind the shared gate. |
| CL-04 | MINOR | DOC-STALE | `CLAUDE.md:40` | Use Cloudflare secret bindings in deployment. | Use server-side Vercel environment secrets in production; Worker bindings remain portable. |
| CL-05 | MINOR | DOC-STALE | `CLAUDE.md:47` | Do not create Cloudflare accounts without approval. | Historical implementation safety wording; current deployment is Vercel. |
| CL-06 | MINOR | DOC-STALE | `CLAUDE.md:53` | Use the approved Cloudflare platform. | Use Vercel React Router + Supabase Postgres for production, with the approved portable D1 boundary. |

`README.md` has no remaining stale statement after the current working-tree update. Its references to D1 are explicitly portability statements, and its current-status table correctly leaves Privy Google/email authentication, CoinGecko, legal publication, and optional AI as outstanding.

## Required document replacements

### `FRONTEND_SPEC.md`

Replace the pre-implementation/current-state assertions as follows:

- **Line 8:** “The implementation, tests, migrations, and production deployment now exist in this repository; the production target is Vercel React Router with Supabase Postgres. Cloudflare Workers/D1 remain a portable compatibility boundary.”
- **Gate 8 (line 23):** “React Router framework mode; shipped runtime Vercel React Router (Node serverless); durable storage Supabase Postgres; Cloudflare Workers/D1 boundaries retained for portability; Privy Google/email authentication enabled in production with Better Auth fallback; optional server-side AI; live Centaur enabled after confirmed access/licence/terms.”
- **Lines 333-334:** describe Vercel React Router and Postgres-backed Better Auth as current; retain D1 only as a compatibility target.
- **Line 368:** “Live evidence is gated on one shared server configuration check: `CENTAUR_API_KEY`, `CENTAUR_LIVE_ENABLED=true`, and `CENTAUR_ACCESS_TERMS_CONFIRMED=true`. The operator’s legal identity gates publication of the privacy notice and terms, not assessment. The maintained registry in `app/lib/approved-pair-registry.ts` is authoritative by default; `SENTRY_PAIR_REGISTRY_*` variables override its provenance/status.”
- **Lines 394 and 398:** “Live Centaur is enabled as of 2026-12-15 because the partner access/licence/terms condition is confirmed. Keep sample/live paths isolated and enforce the shared runtime gate.”
- **Line 402:** prefix the old access finding with “Historical research (2026-12-11):”; add “Sentry partner access and data-display terms were confirmed on 2026-12-15; live evidence is enabled.”
- **Lines 388 and 404:** limit Cloudflare backup/build research to the retained portability boundary and add current Vercel/Supabase operations.

### `APP_BLUEPRINT.md`

- **Line 21:** record the Privy Google/email authentication status as enabled in production, with Better Auth/direct Google OAuth retained as an optional fallback.
- **Lines 32-44:** redraw the production boundary as “Vercel React Router Node serverless → Supabase Postgres,” with external CoinGecko/Centaur/optional AI dependencies. Add a dotted/annotated “retained Workers/D1 portability boundary.”
- **Lines 72-75, 368, 418, 444, 450:** state that access/licence/terms were confirmed on 2026-12-15 and live evidence is enabled; retain the shared three-variable gate.
- **Lines 32-44, 320-340, 391, 413-420, 431, 438:** consistently identify Postgres as current and D1 as alternate portability. Do not rewrite the D1 boundary itself.
- **Line 8:** already updated to Supabase and boot schema; keep it.
- **Line 359:** already updated to separate the historical unavailable period from current live disclosure; keep it.

### `BUILD_GUIDE.md`

- **Line 5:** “This guide records the approved implementation and verification order. The application now exists, is deployed on Vercel, and uses Supabase Postgres. Privy Google/email authentication, CoinGecko commercial activation, legal publication, and optional AI remain operator-gated.”
- **Lines 12, 37-38, 108-120, 125, 230:** change Centaur from “pending/disabled” to “confirmed/enabled on 2026-12-15,” while preserving the shared gate and mode-isolation requirements.
- **Lines 41, 45, 48, 56, 59, 65, 73-81, 98, 158-160, 223:** mark Cloudflare as historical/portable and replace production steps with Vercel + Supabase.
- **Line 193:** already corrected to boot-time idempotent schema with the manual command optional; keep it.
- **Line 197:** already corrected to the three-variable live gate; keep it.

### `CLAUDE.md`

- **Line 30:** “Production platform: React Router framework mode on Vercel Node serverless, Supabase Postgres, Better Auth + Privy Google/email authentication. Workers/D1 remain a portable boundary. Live Centaur is enabled after confirmed access/licence/terms; optional AI is off unless separately approved.”
- **Lines 36-38:** replace “keep disabled/no confirmed access” with the confirmed current status and retain the mode/data guardrails.
- **Lines 40 and 53:** use server-side Vercel secrets and Vercel/Supabase as the approved production platform; retain Worker/D1 compatibility language.
- **Lines 80-85 and 112-117:** already reflect the correct shared live gate and Supabase/boot behavior; keep them.

### `README.md`

No further replacement is required. Preserve its current status table and its explicit statement that D1 compatibility is retained rather than the deployed database.

## Summary table — code deviations requiring fixes

| ID | Severity | Classification | File:line | Defect | Concrete fix |
|---|---|---|---|---|---|
| CD-01 | MAJOR | CODE-DEVIATION | `app/lib/evaluator.ts:40-44`; `app/lib/approved-pair-registry.ts:27-30` | `PAIR_ALLOWLIST` checks only the owner’s policy list. The maintained approved registry is never consulted (`isApprovedPair` is unused outside tests), so a policy can allow `SOL/USD` even though the shipped approved registry does not. This violates `FRONTEND_SPEC.md:380` and `APP_BLUEPRINT.md:135,208`. | Extend the evaluation context to carry the approved pair set, not only provenance. In live/account/agent evaluation, fail or mark unresolved when the normalized symbol is absent from the maintained approved registry, independently of the owner policy list. Add tests for a policy-allowed but registry-absent pair and for live fail-closed behavior. |
| CD-02 | MAJOR | CODE-DEVIATION | `app/lib/evaluator.ts:93-129`; `app/routes/api.checks.sample.ts:29-32` | Pending results live only in a process-local `Map`, while the anonymous identity cookie has `Max-Age=86400`. A Vercel cold start/alternate instance loses the pending result, and the cookie persists beyond the browser session. This conflicts with the session-only requirement (`FRONTEND_SPEC.md:67,361`) and the server-owned pending-run contract (`APP_BLUEPRINT.md:210`, `CLAUDE.md:96`). | Store pending runs in the durable Postgres repository with owner/session binding, an expiry, and a status; use a session cookie without `Max-Age` (or an equivalently session-bound token). Delete expired pending runs. Reconcile `FRONTEND_SPEC.md:361` with the later pending-run contract so it says no anonymous **history** is retained, rather than no server-side pending record. |
| CD-03 | MAJOR | CODE-DEVIATION | `app/lib/agent-contract.ts:11-15`; `app/routes/api.v1.evaluate.ts:16-24,54-56` | The agent request schema has no `requestId`; the server neither deduplicates nor rejects replayed agent requests. This violates the idempotency/replay requirement in `APP_BLUEPRINT.md:90,110,274`. | Add a required caller-generated idempotency key (or make `requestId` required), persist it with the owner/agent/policy key, and return the original result for a repeated key while rejecting a key reused with different input. Add concurrent/replay tests. |
| CD-04 | MAJOR | CODE-DEVIATION | `app/lib/persistence.ts:35-40`; `app/routes/api.agents.ts:5-6`; `app/routes/api.v1.evaluate.ts:22-24` | Credentials map to an owner but not to an allowed policy/permission set; any credential can select any policy owned by that owner. This violates `APP_BLUEPRINT.md:90,114`. | Persist an allowed-policy scope or explicit permission set when issuing a credential, and authorize the requested policy against it server-side. If v1 intentionally allows all owned policies, encode that explicitly in the credential contract and document it rather than claiming policy scoping. |
| CD-05 | MAJOR | CODE-DEVIATION | `app/routes/api.policies.ts:6`; `app/routes/api.policies.$id.ts:5-8`; `app/routes/api.agents.ts:5-6`; `app/routes/api.runs.$id.ts:1`; `app/routes/api.account.ts:4-7` | Cookie-authenticated mutations do not validate `Origin` or CSRF tokens. This violates `APP_BLUEPRINT.md:271,274,366`. | Add a shared same-origin/CSRF guard to every cookie-authenticated mutation (POST/PUT/DELETE), allowing only configured trusted origins and rejecting missing/mismatched origins; exempt bearer-credential agent calls. Add cross-origin tests. |
| CD-06 | MAJOR | CODE-DEVIATION | `app/routes/api.checks.sample.ts:20`; `app/routes/api.checks.live.ts:26`; `app/routes/api.v1.evaluate.ts:8` | No rate limiting or abuse control exists on public sample/live or agent evaluation routes, despite explicit requirements in `APP_BLUEPRINT.md:266,274` and `BUILD_GUIDE.md:428`. | Add a shared rate limiter keyed by IP/session/credential (with bounded configuration and truthful `429` responses). Ensure agent credentials have a separate quota and that the public sample route cannot spend provider quota beyond its intended live/sample boundary. |
| CD-07 | MAJOR | CODE-DEVIATION | `app/routes/api.checks.sample.ts:28`; `app/routes/api.checks.live.ts:28`; `app/routes/api.v1.evaluate.ts:17` | These routes call `request.json()` directly, so the 32 KiB body bound in `app/lib/validation.ts:19-23` is not enforced. Only `/api/checks` uses `readJsonBody`. This violates `APP_BLUEPRINT.md:114`. | Parse all evaluation bodies with `readJsonBody(request)` and return a safe 413/400 for oversized or malformed bodies; add boundary tests for all evaluation routes. |
| CD-08 | MAJOR | CODE-DEVIATION | `app/routes/runs.tsx:176-179`; `app/routes/runs.$runId.tsx:79-87` | Saved account runs link to `/runs/:runId`, but that loader reads only `sessionStorage`; a saved-run URL returns 404 even though the list contains it. This violates the selected-run/detail requirement in `FRONTEND_SPEC.md:205,208`. | Make the detail loader resolve session runs first, then an authenticated owner-scoped durable run, preserving the same owner predicate used by the repository. Return 404 for another owner and retain list filters/back behavior. Add a saved-run loader test. |
| CD-09 | MAJOR | CODE-DEVIATION | `app/routes/privacy.tsx:30-33`; `app/routes/terms.tsx:26-29` | On successful publication the loaders return `Response.json(...)`, so the routes emit raw JSON instead of rendering the privacy notice/terms component. This violates the legal publication contract in `APP_BLUEPRINT.md:466-475` and `CLAUDE.md:98-103`. | Throw/return a 404 `Response` only when facts are missing; on success return loader **data** (an object) so the component renders. Add a published-notice route test asserting notice content, not JSON. |
| CD-10 | MAJOR | CODE-DEVIATION | `app/root.tsx:19-39` | The root loader returns `legalConfiguration` to the client even when a notice is not publishable. This violates `CLAUDE.md:102` (“only once publication is allowed”) and risks exposing partially supplied legal facts. | Do not return raw legal values from the root loader. Return only the per-notice publication booleans/missing labels, and compute the `LegalLinks` publication decision on the server or pass only a boolean for each notice. |
| CD-11 | MAJOR | CODE-DEVIATION | `app/routes/api.account.ts:4-7`; `app/lib/postgres-repository.ts:75`; `app/lib/persistence.ts:42` | Account deletion removes Sentry-owned runs/policies/agents/candidates but leaves the Better Auth `user`, `session`, `account`, and `verification` rows. The endpoint therefore does not delete the account itself, contrary to the active-store account/link deletion requirement in `FRONTEND_SPEC.md:207,388` and `APP_BLUEPRINT.md:85,332`. | Delete the authenticated Better Auth user/session/account records and linked Sentry records in a coordinated transaction (or invoke the auth adapter’s supported account deletion transaction), then verify no owner rows or active sessions remain. |
| CD-12 | MAJOR | CODE-DEVIATION | `app/lib/validation.ts:3-4`; `app/lib/agent-contract.ts:11-15`; `app/lib/sample.ts:1` | The schema identifier is `FIX.4.4:NewOrderSingle@JSONv1`, while the approved profile says FIX **Latest** `NewOrderSingle` with FIX JSON v1. The implementation and public example therefore identify the wrong FIX protocol profile (`FRONTEND_SPEC.md:379`; `APP_BLUEPRINT.md:128,136-138`). | Define one authoritative schema identifier for the approved FIX Latest JSON v1 profile, update validation/sample/agent examples/tests together, and reject the obsolete FIX 4.4 identifier after a deliberate compatibility decision. Do not silently call a FIX 4.4 envelope “FIX Latest.” |
| CD-13 | MINOR | CODE-DEVIATION | `app/routes/check.tsx:446`; `app/routes/sources.tsx:195` | Sources links use `pendingRunId` as the originating run id, but Runs uses the separate session-run id (and saved runs use a third id). “Back to originating run” therefore does not resolve. | Carry the actual session/saved run id in the result/provenance used by the Sources link, or map pending run id to the corresponding display run id server-side. Test both anonymous and saved flows. |
| CD-14 | MINOR | CODE-DEVIATION | `app/routes/check.tsx:431-435`; `app/styles/app.css:242-245` | Gate Trace mounts once when the first result appears, but a later assessment updates the same DOM nodes without remounting them, so the one-pass animation does not illuminate again for the new completed check. | Remount the Gate Trace subtree with a per-run key (for example the assessment run/pending id), while retaining the reduced-motion static equivalent. Add a behavioral test or DOM assertion for distinct run keys. |
| CD-15 | MINOR | CODE-DEVIATION | `app/routes/api.checks.sample.ts:36-38`; `app/routes/api.checks.live.ts:69-80` | Sample/live responses omit `policyVersion`, while account/agent responses include it. This violates the requirement that the response record the applied policy version (`APP_BLUEPRINT.md:84`). | Add `policyVersion: policy.version` to both sample and live response envelopes (including fallback/error-result envelopes where a verdict is returned) and verify it in route-contract tests. |

## Internal contradictions between documents

1. **Live gate:** `FRONTEND_SPEC.md:368` says operator legal identity is part of the live gate; `APP_BLUEPRINT.md:212`, `CLAUDE.md:83-84`, `BUILD_GUIDE.md:197`, the code, and the operator’s stated requirement say it is not. **Losing side:** `FRONTEND_SPEC.md:368` (FS-05).
2. **Pair registry source:** `FRONTEND_SPEC.md:368` requires the three `SENTRY_PAIR_REGISTRY_*` environment variables; `APP_BLUEPRINT.md:208` and `CLAUDE.md:87-91` say the maintained registry is authoritative and environment values override provenance/status. **Losing side:** `FRONTEND_SPEC.md:368` (FS-06). Independently, the code does not enforce the registry’s pair set (CD-01).
3. **Production platform:** `APP_BLUEPRINT.md:21,32-44` and `CLAUDE.md:30` describe Cloudflare/Workers/D1 as current, while `APP_BLUEPRINT.md:21,301-318`, `CLAUDE.md:112-117`, and `README.md` identify Vercel + Supabase as current and D1 as portable. **Losing side:** the Cloudflare-as-current passages (AB-02, AB-12-14, CL-01).
4. **Privy Google/email authentication status:** `APP_BLUEPRINT.md:21` says the consent screen is published, while `README.md` says OAuth still awaits credentials and publication. **Losing side:** `APP_BLUEPRINT.md:21` (AB-01).
5. **Migrations:** `BUILD_GUIDE.md:193` previously required a manual pre-deploy command, while `FRONTEND_SPEC.md:371`, the code, and the current working-tree `BUILD_GUIDE.md:193` say boot applies the schema. The manual-command wording is already corrected and is not counted as a remaining finding.
6. **Anonymous pending runs:** `FRONTEND_SPEC.md:361` says nothing anonymous is written to a cookie or server; `APP_BLUEPRINT.md:210` and `CLAUDE.md:96` require a server-owned anonymous pending run bound to a session cookie. This is a genuine specification contradiction. The later pending-run contract is the more specific save-run design, so `FRONTEND_SPEC.md:361` should be reworded to prohibit anonymous **history** rather than a short-lived pending save record; the implementation still needs CD-02’s durable/session-bound fix.

## Verification and limitations

- `npm test -- --reporter=dot` passed: **76 test files, 284 tests**.
- No live provider call was made by this audit, so current production secret values and remote schema state were accepted from the operator’s stated reality, while implementation wiring was verified statically.
- No production deployment, database migration, or external mutation was performed.
- A formal browser/device WCAG 2.2 AA audit remains outstanding, as the specifications already acknowledge.
