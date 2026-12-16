# Sentry frontend independent re-audit

> **Historical audit snapshot — 2026-12-15. Not the current implementation. The listed findings were closed in later commits; see `SPEC_AUDIT.md`. Current authentication is Privy Google/email with Better Auth fallback, and production is Vercel/Supabase.**

> **Current-status note (2026-12-16):** This file is a dated research/audit record, not the live product-status source of truth. Production now uses Privy Google/email authentication, Supabase Postgres, published privacy/terms notices, and enabled live Centaur evidence. CoinGecko has a production API key, but its importer remains disabled until the operator separately records commercial-terms acceptance, enables the importer, and configures the approved exchange allowlist. See README.md, AUDIT.md, and SPEC_AUDIT.md for current status.


**Date:** 2026-12-15  
**Specification:** `FRONTEND_SPEC.md`  
**Original audit:** `.research/frontend-audit.md`  
**Closure claim audited:** `SPEC_AUDIT.md`  
**Method:** read-only source audit of the shipped implementation and relevant loader/action/repository paths. I did not trust `SPEC_AUDIT.md` or source-grep tests as proof of behavior. The shipped suite (**57 files / 208 tests**), typecheck, lint, and production build all pass, but several of those tests prove only that strings exist.

## Executive verdict

The closure is **not verified**. The visual shell, responsive rail, token list, skip link, route focus, footer disclosure, legal-link gating, session ledger, owner-scoped repositories, and several route-level fixes are real. But the most important interactive path is broken: both Landing forms omit the now-required `policyId`, so the endpoints reject both sample and live checks with HTTP 400. The shared live-access gate is also bypassed by three live-capable API routes. Several other fixes are markup-shaped rather than behaviorally complete.

**Original gaps:** **22 TRUE / 8 PARTIAL / 2 FALSE**.  
**New gaps:** **18** — **11 MAJOR, 6 MINOR, 1 BLOCKER**.  
**Regressions:** sample/live labeling/state restoration, Sources/run provenance, legal-link publication, and D1 account cleanup are affected.

---

## (a) Verdict table for the 32 original gaps

“TRUE” means the specific original gap is closed in behavior, not merely that a token appears in source.

| # | Verdict | Independent evidence |
|---:|---|---|
| 1 | **PARTIAL** | A separate `LIVE CENTAUR` branch and truthful unavailable copy now exist (`app/routes/home.tsx:130-156`), but both Landing forms post without `policyId` (`home.tsx:65-70`) while `/api/checks/sample` and `/api/checks/live` require it (`api.checks.sample.ts:22-24`, `api.checks.live.ts:29-32`). The interactive Landing path therefore returns 400. Its unavailable fallback is also hard-coded HOLD (`components/landing/live-state.ts:34`), not resolved from the selected policy. |
| 2 | **TRUE** | Distinct, ordered provenance, “How the gate works,” advisory boundary, and closing CTA sections now exist (`app/routes/home.tsx:159-195`). |
| 3 | **TRUE** | At `min-width:1024px`, the shell is a 240px grid column and the rail becomes a vertical full-height spine (`app/styles/app.css:231-240`). All five links remain in the shell (`app/components/AppShell.tsx:5-11,37-47`). |
| 4 | **TRUE** | Active navigation uses `font-weight:800` plus a connected border marker (`app/styles/app.css:94`). |
| 5 | **TRUE** | Check exposes a policy select (`app/routes/check.tsx:201-206`), sends `policyId` (`check.tsx:140-145`), and both endpoints resolve it without cross-owner access (`api.checks.sample.ts:9-15`, `api.checks.live.ts:18-24`). |
| 6 | **PARTIAL** | `/api/checks/live` and the Landing/Sources gate use `resolveCentaurAccess` (`api.checks.live.ts:14-15,34-45`; `centaur-access.ts:52-61`), but `api.checks.ts:17`, `api.v1.evaluate.ts:22`, and `api.evidence.$reference.ts:8` still call live evidence using only `CENTAUR_LIVE_ENABLED`. On a provider 503, Check discards the returned fallback result and shows only an error string (`check.tsx:148-151`). |
| 7 | **FALSE** | Check now renders evidence, pair registry, freshness, and explanation (`app/routes/check.tsx:237-259`), but the values are not authoritative in all modes: `evaluate` defaults every call to `source: "sample fixture"` (`app/lib/evaluator.ts:26`), and the live route calls it without approved-registry context (`api.checks.live.ts:52`). Live results therefore report the sample pair-registry fixture. `not_requested` explanations are also rendered as `Explanation unavailable` (`check.tsx:154-155,255-258`). |
| 8 | **PARTIAL** | The deterministic result is no longer cleared before a request (`app/routes/check.tsx:133-155`), so it survives a failed request. There is still no independent explanation request/failure path: `explanation` is embedded in the same assessment response, and no Gemini/service path exists. The state machine promised by the closure is not implemented. |
| 9 | **PARTIAL** | Save run and an onboarding handoff exist (`app/routes/check.tsx:75-105,107-131,260-265`), but “Save run” reruns the assessment instead of persisting the displayed completed result (`check.tsx:80-86`). It can save a different fresh evaluation, not the run the user chose to save. |
| 10 | **PARTIAL** | Selection and filters are URL query parameters (`app/routes/runs.tsx:64-70,100-116`) and scroll is restored. Mobile detail is not a separate route: it is the same `/runs` route conditionally rendering a panel (`runs.tsx:145-146,148-201`). |
| 11 | **TRUE** | Session and saved runs carry evidence/provenance/freshness/explanation (`app/lib/session-runs.ts:7-25`; `app/components/RunEvidence.tsx:15-49`), and Runs renders the shared component (`app/routes/runs.tsx:186-188`). |
| 12 | **TRUE** | A 401 retains the intended draft, exposes Google onboarding, and automatically resubmits after authentication (`app/routes/policies.tsx:61-94,108-131,207-210`). |
| 13 | **TRUE** | Edits set and display `Unsaved changes`; Cancel calls `restorePolicy`, which restores saved values and clears dirty state (`app/routes/policies.tsx:156-169,186-190,211,279`). |
| 14 | **PARTIAL** | Rule Sheet rows are selectable and the selected rule’s explanation/value editor is in context (`app/routes/policies.tsx:224-276`). But the heading permanently claims “Guided builder · Step 1 of 3” while there is no step state or navigation (`policies.tsx:204-205`); this is not the specified short guided creation flow. |
| 15 | **TRUE** | Sources now has a URL-addressable list/detail, sanitized permitted content, attribution, original link, and mobile Back (`app/routes/sources.tsx:45-80,107-160`). This closes the original list/detail gap, though focus-specific defects are listed below. |
| 16 | **TRUE** | Sentry registry configuration and CoinGecko candidate provenance are separate labeled sections (`app/routes/sources.tsx:171-188`). |
| 17 | **TRUE** | Integrate renders the required ordered headings from advisory boundary through revoke (`app/routes/integrate.tsx:113-171`). |
| 18 | **TRUE** | A Clipboard API copy action with accessible success/fallback feedback and an explicit secure-storage warning are present (`app/routes/integrate.tsx:129-136`; `components/integrate/integration-helpers.ts:62-75`). |
| 19 | **PARTIAL** | The shown body is accepted by the endpoint and is a valid inert FIX intent (`app/components/integrate/integration-helpers.ts:18-44`; `api.v1.evaluate.ts:16-23`), but it is a hand-duplicated TypeScript shape, not generated from a shared API schema, and is not labeled illustrative. The response example also omits the actual `ownerId` field returned at `api.v1.evaluate.ts:25`. |
| 20 | **TRUE** | A password-type, page-memory-only credential input exists and the missing-credential guidance links to the setup steps (`app/routes/integrate.tsx:80-86,149-165`). |
| 21 | **TRUE** | A skip link is the first shell element and targets `#main` (`app/components/AppShell.tsx:27-32,50`). |
| 22 | **TRUE** | Route pathname changes focus the new route `h1` with `tabindex=-1` and no trap (`app/components/AppShell.tsx:17-25`). |
| 23 | **TRUE** | ALLOW/HOLD/BLOCK have circle, diamond, and double-square cues in addition to text (`app/components/Verdict.tsx:10-21`; `app/styles/app.css:146-149`). |
| 24 | **TRUE** | Every exact §4 token is present with the specified value, including durations, easing, and layer tokens (`app/styles/app.css:1-31`). |
| 25 | **TRUE** | Primary and secondary buttons use `font:600 14px/1.2 var(--font-sans)` (`app/styles/app.css:108-123`). |
| 26 | **TRUE** | `.status` now matches the complete §4 recipe (`app/styles/app.css:131-142`). |
| 27 | **TRUE** | `.mono` includes `font-variant-numeric:tabular-nums` and `overflow-wrap:anywhere` (`app/styles/app.css:177`). |
| 28 | **TRUE** | Gutters are 16px below 480px, 20px from 480px, 24px from 768px, and 32px from 1200px (`app/styles/app.css:97,170,202-210`). |
| 29 | **TRUE** | The stylesheet has a 120ms route-opacity transition, 160ms base button transition, 120ms status transition, shared easing, and a reduced-motion override (`app/styles/app.css:98,120,141,242-252`). |
| 30 | **PARTIAL** | Privacy/terms are not registered and links are hidden while legal facts are missing (`app/routes.ts:3-6`; `app/components/LegalLinks.tsx:29-37`), so they are not prematurely published. But once the three facts exist, the footer renders `/privacy` and `/terms` links while those routes remain permanently unregistered, producing 404s. “Unregistered until publication is allowed” is not actually implemented. |
| 31 | **TRUE** | The full §2 advisory disclosure is present in the footer (`app/components/AppShell.tsx:72-81`). |
| 32 | **PARTIAL** | The over-broad `aria-live` on the whole result column is gone, but no dedicated concise polite pending/result live region was added. “Checking” is only a button label and result arrival is not announced (`app/routes/check.tsx:220,223-225`). |

### Original-gap count

- **TRUE: 22**
- **PARTIAL: 8**
- **FALSE: 2**

---

## (b) New gaps missed by the original audit

### NG-01 — BLOCKER — Landing’s interactive sample/live forms cannot run

- **Spec:** “The live branch must be backed by the actual check pathway. The default demo path uses clearly labeled synthetic `SAMPLE DATA` fixtures and the real deterministic evaluator” (§5 Landing).
- **Evidence:** `app/routes/home.tsx:65-70` posts only `{ intent }`; `app/routes/api.checks.sample.ts:22-24` and `app/routes/api.checks.live.ts:29-32` return 400 unless `policyId` is present.
- **Impact:** The headline public-demo action on Landing is dead in both modes. This also means closure row 1 is not behaviorally true.
- **Concrete fix:** Send `policyId: "sample-demo-v1"` (or a server-provided allowed policy id) with the Landing request and validate the chosen policy server-side. Add a behavioral route test that posts the Landing form and asserts a deterministic verdict, not a source-string test.

### NG-02 — MAJOR — Three live-capable API routes bypass the shared access/licence/terms gate

- **Spec:** “The separate `LIVE CENTAUR` path is available only after access/terms are confirmed” (§2); live Centaur mode requires the credential, enablement, written permission/terms, and legal identity (§12b).
- **Evidence:** `app/routes/api.checks.ts:17`, `app/routes/api.v1.evaluate.ts:22`, and `app/routes/api.evidence.$reference.ts:8` call `resolveCentaurEvidence` with `liveEnabled` based only on `CENTAUR_LIVE_ENABLED`; none calls `resolveCentaurAccess`. The gate is used by Landing, `/api/checks/live`, and Sources (`app/lib/centaur-access.ts:52-61`).
- **Impact:** Enabling the env switch can cause live provider requests even when operator access/terms/legal confirmation is absent. `SPEC_AUDIT.md` row 41/closure row 32’s “one shared gate” claim is false for these paths.
- **Concrete fix:** Make `resolveCentaurAccess` mandatory in every live-capable route, including the authenticated account-check, agent-evaluation, and evidence-reference endpoints. Add negative tests for each route with `CENTAUR_LIVE_ENABLED=true` but missing terms/legal facts.

### NG-03 — MAJOR — Live unavailable/denied responses discard the configured fallback result in Check

- **Spec:** “live mode shows the actual unavailable status and configured fallback” (§2); Check error states require “distinct status, retry/cancel rules” (§7).
- **Evidence:** The live endpoint returns the evaluated fallback plus `sourceStatus` on a non-2xx response (`app/routes/api.checks.live.ts:34-45,59-68`), but Check’s non-OK branch reads only `reason/error/sourceStatus` and discards `verdict`, `checks`, and `freshness.fallbackApplied` (`app/routes/check.tsx:146-151`). Provider `denied`, `rate_limited`, `partial`, and `incomplete` are flattened to “Centaur evidence is not currently available” (`api.checks.live.ts:59-68`).
- **Concrete fix:** Parse the non-2xx body and render its fallback verdict, checks, freshness, fallback, and exact source status in a recovery panel. Keep distinct denied/rate-limited/partial messages.

### NG-04 — MAJOR — Live results report the sample pair-registry fixture

- **Spec:** `pairRegistry` must “distinguish sample fixture from the approved registry” (§6); “Never mix sample and live evidence” (§2).
- **Evidence:** `evaluate` defaults to `{ version: "sample-fixture-v1", source: "sample fixture" }` (`app/lib/evaluator.ts:21-27`), and the live route calls it with no registry override (`app/routes/api.checks.live.ts:47-52`). The same default affects account and agent routes (`api.checks.ts:18`; `api.v1.evaluate.ts:23`).
- **Concrete fix:** Load the maintained Sentry-approved registry/review metadata and pass it explicitly to live/account/agent evaluation. Only the sample endpoint should pass sample registry context. Reject live evaluation if approved registry context is unavailable rather than labeling it sample.

### NG-05 — MAJOR — Check reload loses the assessment mode and can relabel a live result as sample

- **Spec:** “Never display or mix fixture evidence as live”; “Separate `SAMPLE INPUT`, `PAPER MODE`, `LIVE CENTAUR`, `REPLAY` and `UNAVAILABLE` labels where relevant” (§6).
- **Evidence:** Session state stores `{intent,result,policyId}` but not `mode` (`app/routes/check.tsx:24,62-73`); `mode` always initializes to `"sample"` (`check.tsx:47`).
- **Impact:** Reloading after a live result can display live evidence under a `SAMPLE DATA` tag. This directly regresses sample/live separation.
- **Concrete fix:** Store and restore `mode`, associate the stored result with its mode, and validate the restored label against the result provenance before rendering.

### NG-06 — MAJOR — Changing mode or policy leaves a prior result visible under the new selection

- **Spec:** A completed result must show the policy/evidence context actually used; sample/live evidence must never be mixed (§2, §5, §6).
- **Evidence:** Mode and policy can change independently (`app/routes/check.tsx:195-205`) while the old `result` remains mounted (`check.tsx:225-266`). The result does not store or display its mode/policy id.
- **Impact:** A sample result can appear beneath `LIVE CENTAUR`; a result evaluated under policy A can appear after selecting policy B.
- **Concrete fix:** Store `mode`, `policyId`, and policy version in result metadata; render that immutable provenance. Clear or explicitly mark the previous result stale when evaluation context changes.

### NG-07 — MAJOR — Runs falsely says anonymous assessments are never sent to the server

- **Spec:** Anonymous assessment state/results are session-only, while §2 explicitly requires a server-side assessment.
- **Evidence:** `app/routes/runs.tsx:176` says “They are never sent to the server.” The assessment intent is sent to `/api/checks/*` (`app/routes/check.tsx:140-145`). What is not sent/persisted is the anonymous ledger entry.
- **Concrete fix:** Replace with: “These ledger entries are never sent or persisted on the server; the assessment request is processed server-side and is not retained as anonymous history.”

### NG-08 — MAJOR — Sources is not focused on evidence used by checks and collapses event/message identity

- **Spec:** “Focused Centaur-backed evidence used by checks”; “Distinguish Centaur events, messages, positions and trade views; do not collapse different IDs or assume the same timestamp semantics” (§5 Sources).
- **Evidence:** Sources resolves the unscoped feed (`app/routes/sources.tsx:61-63`), while checks scope by asset (`api.checks.live.ts:47-51`). The adapter reduces each trade event to a message reference and omits the event id (`app/lib/centaur.ts:145-187`); only `CentaurPosition` is distinguished (`centaur.ts:130-136`).
- **Concrete fix:** Expose typed references (`event`, `message`, `position`, `trade view`) with their own ids/timestamps, and scope the Sources ledger to the pair/check context that produced the evidence.

### NG-09 — MAJOR — The originating-run link is supported by a query parameter but never created

- **Spec:** Sources must “Preserve originating run link” (§5); direct Back returns “to originating run when opened from a run” (§3).
- **Evidence:** Sources honors `?run=` (`app/routes/sources.tsx:113,158`), but RunEvidence only renders the external “Original source” link (`app/components/RunEvidence.tsx:24-28`); no UI creates `/sources?source=...&run=...`.
- **Concrete fix:** Add an in-app “Open evidence ledger” link from Check/RunEvidence carrying both source reference and run id, and make the source list/detail preserve both.

### NG-10 — MAJOR — Legal links become 404s when legal publication facts are supplied

- **Spec:** Footer includes “privacy/terms when published” (§5 Footer); the privacy notice cannot be published until all legal facts exist (§12b).
- **Evidence:** `LegalLinks` renders `/privacy` and `/terms` once three values exist (`app/components/LegalLinks.tsx:15-37`), but `app/routes.ts:3-6` never registers either route. The working-draft modules are unreachable.
- **Impact:** The “publication allowed” state creates broken navigation; the closure claim that documents are “unregistered until publication is allowed” is not implemented.
- **Concrete fix:** Introduce an explicit publication state: either conditionally expose registered routes at build/runtime with complete legal content, or keep links absent until those routes exist. Do not use client-side facts as the publication gate alone.

### NG-11 — MAJOR — “Save run” saves a newly recomputed run, not the displayed completed run

- **Spec:** Save run performs “server persistence” of the intended completed assessment and resumes the intended action after onboarding (§7); account runs persist the assessed result (§2/§3).
- **Evidence:** `saveRun` posts the current intent with `save:true` (`app/routes/check.tsx:75-86`), causing the endpoint to evaluate again and create a new run (`api.checks.sample.ts:25-30`; `api.checks.live.ts:52-57`). The displayed result is not identified.
- **Impact:** The saved record can differ from what the user reviewed (freshness/evidence/time changed), and the label “Save run” is misleading.
- **Concrete fix:** Have the initial server evaluation create a server-owned pending run and return a save token/id; Save should persist that exact result after onboarding. Do not accept a client-authored result.

### NG-12 — MAJOR — Policies’ “3-step guided builder” is a label, not a guided flow

- **Spec:** “First saved policy opens a short guided builder” (§5 Policies).
- **Evidence:** The heading always says “Step 1 of 3” (`app/routes/policies.tsx:204`), but there is no step index, wizard state, next/back step control, or distinct steps; all fieldsets are rendered together (`policies.tsx:212-278`).
- **Concrete fix:** Implement a real short wizard (for example: name/fallback → select and configure rules → review/save) and start creation in that flow; retain contextual Rule Sheet editing for existing policies.

### NG-13 — MINOR — `not_requested` is conflated with `Explanation unavailable`

- **Spec:** The AI state inventory distinguishes “not requested/disabled” from “unavailable” (§7); AI failure specifically uses `Explanation unavailable` (§5).
- **Evidence:** The evaluator always returns `{status:"not_requested"}` (`app/lib/evaluator.ts:69`), while Check maps every non-available state to `unavailable` (`app/routes/check.tsx:154-155`) and renders `Explanation unavailable` (`check.tsx:255-258`).
- **Concrete fix:** Render `Explanation not requested` for `not_requested`/disabled and reserve the exact `Explanation unavailable` string for an actual explanation failure.

### NG-14 — MINOR — Reduced-motion mode still applies a positional pressed transform

- **Spec:** “Support … reduced-motion preference” (§9); the Gate Trace reduced-motion rule forbids positional animation (§7).
- **Evidence:** `.btn:active` and other buttons apply `transform:translateY(1px)` (`app/styles/app.css:181`); the reduced-motion block disables animation and transition but not transforms (`app/styles/app.css:249-252`).
- **Concrete fix:** Under `prefers-reduced-motion: reduce`, neutralize the pressed transform or replace it with a non-positional color/border cue.

### NG-15 — MINOR — Sample evidence is reported as freshness `missing`

- **Spec:** Freshness must be truthful; missing values are unknown, not silently coerced (§6).
- **Evidence:** Unless the max-age rule is enabled, `evaluate` maps `evidence.state === "present"` to freshness `missing` (`app/lib/evaluator.ts:47-50`). The default sample policy has max-age disabled (`app/lib/policy.ts:23-26`).
- **Impact:** A successful sample check displays `missing` freshness despite present sample evidence.
- **Concrete fix:** Add/use a truthful non-missing freshness state for present-but-not-age-scored evidence, or define age/freshness independently of the max-age rule.

### NG-16 — MINOR — The integration example is not generated from the real shared schema

- **Spec:** “Request example must be generated from the real API schema or unmistakably marked illustrative” (§5 Integrate).
- **Evidence:** `AgentRequestBody` is a separate hand-written shape (`app/components/integrate/integration-helpers.ts:1-18`), not imported from the API contract. The response example (`integration-helpers.ts:47-59`) omits `ownerId`, which the endpoint returns (`app/routes/api.v1.evaluate.ts:25`).
- **Concrete fix:** Export a shared Zod schema/type used by the endpoint and derive both examples from it, or label them unmistakably illustrative.

### NG-17 — MINOR — Focus management ignores same-route query navigation

- **Spec:** “Route content … focus moves to new route heading after navigation” (§7).
- **Evidence:** The effect depends only on `location.pathname` (`app/components/AppShell.tsx:17-25`), so Runs/Sources selection navigation within the same path does not move focus to the selected detail heading.
- **Concrete fix:** Depend on the relevant navigation key/location change, and focus the selected detail heading when a list item opens a detail view.

### NG-18 — MINOR — D1 account deletion does not remove pair-candidate linked records

- **Spec:** Deletion removes active-store records and linked records immediately (§12 completed decisions); `SPEC_AUDIT.md` also claims D1 compatibility and complete account deletion.
- **Evidence:** Postgres and in-memory deletion remove candidates (`app/lib/postgres-repository.ts:75`; `app/lib/persistence.ts:42`), but D1 deletion removes only runs, policies, and agents (`app/lib/persistence.ts:119`).
- **Concrete fix:** Delete `pair_candidate_imports` for the owner in `D1Repository.deleteAccount` and add a D1-specific deletion test.

---

## (c) Complete motion inventory for `app/styles/app.css`

Motion is **required, not forbidden**. The specification says: “Restrained, event-driven motion and reduced-motion support” (§1 Gate 6); “Gate Trace … illuminates intent → evidence → policy → verdict once after a completed check” (§1); “Shared short transition: 120ms. Base state transition: 160ms” (§7); and “Reduced-motion preference: no positional animation; show a static connected highlight” (§7).

### Animations, keyframes, transitions, and transforms

| File:line | Inventory item | Behavior | §7 / reduced-motion assessment |
|---|---|---|---|
| `app/styles/app.css:98` | `.route-content { opacity:1; transition:opacity var(--duration-page) var(--ease-out); animation:route-content-enter var(--duration-page) var(--ease-out) both }` | Route opacity transition plus a 120ms entrance animation; pathname-keyed remount replays it. | Uses the specified 120ms/easing and does not block input. It duplicates transition and animation mechanisms, and briefly hides content, but is conformant in isolation. Reduced motion disables it at line 250 and restores opacity at 251. |
| `app/styles/app.css:120` | `.btn { transition:background-color … 160ms …, color … 160ms …, border-color … 160ms … }` | Base button feedback. | Uses the 160ms base duration and shared easing; conformant. Disabled by reduced motion at line 250. |
| `app/styles/app.css:141` | `.status { transition:color 120ms, border-color 120ms }` | Verdict/rule status color and border transition; text updates immediately. | Uses the shared 120ms timing; conformant. Disabled under reduced motion. |
| `app/styles/app.css:146-149` | `.cue-allow` circle; `.cue-hold { transform:rotate(45deg) }`; `.cue-block` double-border square | Static non-color outcome shapes. | The HOLD rotation is a static shape cue, not animation, and should remain under reduced motion. Conformant to the non-color-cue rule. |
| `app/styles/app.css:181` | `.btn:active,.btn.secondary:active,.segmented button:active { transform:translateY(1px) }` | Immediate 1px pressed positional feedback. | Brief and non-blocking, but it is positional and is **not neutralized** by the reduced-motion rule. Minor nonconformance (NG-14). |
| `app/styles/app.css:242` | `@keyframes route-content-enter { from { opacity:0 } to { opacity:1 } }` | Route opacity-only entrance. | No invented measurements; 120ms/easing at line 98. Reduced motion disables it. |
| `app/styles/app.css:243` | `@keyframes gate-trace-once { from { border-color:var(--border) } to { border-color:var(--action-primary) } }` | One-pass highlight of a trace stage. | Non-positional, one-pass, and does not delay verdict text. Conformant as a restrained highlight, though it is a border-color flash rather than a connected line traveling across stages. |
| `app/styles/app.css:244` | `[data-motion=one-pass] li { animation:gate-trace-once var(--duration-base) var(--ease-out) both }` | Animates all four trace rows with staged delays. | Mounted only with a completed result (`app/routes/check.tsx:225-231`). Uses the 160ms base duration/shared easing. The last stage begins at 240ms and ends at 400ms; still brief and non-blocking. |
| `app/styles/app.css:245` | second stage `animation-delay:.08s` | Ordered stage 2. | Conformant. |
| `app/styles/app.css:246` | third stage `animation-delay:.16s` | Ordered stage 3. | Conformant. |
| `app/styles/app.css:247` | fourth stage `animation-delay:.24s` | Ordered stage 4. | Conformant to order. |
| `app/styles/app.css:249-252` | `@media (prefers-reduced-motion:reduce) { *,*::before,*::after { animation:none!important; transition:none!important; scroll-behavior:auto!important } … }` | Removes animation/transition/scroll motion and supplies a static 4px trace highlight. | Static connected highlight exists and satisfies the Gate Trace reduced-motion requirement. It does not neutralize the pressed-state transform at line 181. |

### Motion summary

- **Named `@keyframes`:** 2 — `route-content-enter`, `gate-trace-once`.
- **Animation applications:** route entrance plus Gate Trace.
- **Ordinary transition declarations:** 3 rule blocks — route opacity, button state, status state.
- **Transform declarations:** 2 — static HOLD-cue rotation and pressed-button `translateY(1px)`.
- **Infinite/pulse/flash/progress animations:** none.
- **Verdict delay:** none; verdict text is rendered with the completed result.
- **Reduced motion:** route/status/button animations and transitions are removed; Gate Trace has a static highlight. The pressed-button positional transform remains.

---

## (d) Regression check

| Previously correct area | Result | Evidence / regression |
|---|---|---|
| Sample/live separation | **REGRESSED / still incomplete** | Separate endpoints remain, but Landing no longer works without `policyId` (`home.tsx:65-70` vs `api.checks.sample.ts:22`); Check mode is not persisted and old results survive context changes (`check.tsx:47,62-73,195-205`). |
| Owner scoping | **PASS with caveat** | Check policy resolution is owner-scoped (`api.checks.sample.ts:9-15`; `api.checks.live.ts:18-24`); agent evaluation requires an owned policy (`api.v1.evaluate.ts:13-21`). The bypassed live access gate (NG-02) is separate from owner scoping. |
| sessionStorage-only anonymous ledger | **PASS** | The ledger uses `sessionStorage` only, capped at 50 (`app/lib/session-runs.ts:27-72`). No `localStorage` use exists in application code. The Runs sentence claiming assessments are never sent is false (NG-07), but the ledger-entry implementation itself is sound. |
| No raw Centaur source text persisted | **PASS** | Persisted run results store evidence metadata only (`app/lib/session-runs.ts:3-13`; `app/lib/types.ts:48`). Sources renders sanitized text transiently (`app/routes/sources.tsx:65-70`; `app/lib/centaur.ts:62-71`). |
| No silent rule pre-enablement | **PASS** | New user policies start with all rules disabled and only HOLD as the approved evidence fallback (`app/routes/policies.tsx:37-44,96-105`; `app/lib/policy.ts:27-29`). |
| Policy versioning | **PASS** | In-memory, Postgres, and D1 updates increment the persisted version (`app/lib/persistence.ts:32,112`; `app/lib/postgres-repository.ts:66`). |
| Account deletion | **PARTIAL** | Postgres and in-memory paths remove linked runs/policies/agents/candidates (`app/lib/postgres-repository.ts:75`; `app/lib/persistence.ts:42`), but D1 omits candidates (`app/lib/persistence.ts:119`). |
| Unsaved policy edits retained on failure | **PASS** | Validation/save failures do not reset the form; the intended draft is retained (`app/routes/policies.tsx:108-136`). |
| Agent credential one-time reveal | **PASS** | The API returns plaintext only on creation and the UI does not refetch it (`app/routes/api.agents.ts:5-6`; `app/routes/integrate.tsx:129-136`). |
| Legal publication gate | **REGRESSED / incomplete** | Pre-publication exposure is fixed, but the publication state yields dead footer links (NG-10). |
| Runs evidence detail | **PASS** | Session and server-run evidence are rendered (`app/components/RunEvidence.tsx:15-49`; `app/routes/runs.tsx:186-188`). |
| Sources provenance | **PASS but incomplete focus** | Registry and candidate provenance are separated; source types/focus are not (NG-08). |

---

## (e) Verification of the `SPEC_AUDIT.md` “FRONTEND_SPEC gap closure” rows

| Closure row | Claim verdict | Reason / evidence |
|---:|---|---|
| 1 | **FALSE** | The branch exists, but Landing posts no `policyId` and both endpoints return 400 (`home.tsx:65-70`; `api.checks.sample.ts:22-24`). |
| 2 | **TRUE** | Distinct ordered sections exist (`home.tsx:159-195`). |
| 3 | **TRUE** | 240px vertical desktop spine exists (`app.css:231-240`). |
| 4 | **TRUE** | `font-weight:800` plus marker (`app.css:94`). |
| 5 | **TRUE** | Check policy select and owner-scoped `policyId` path work (`check.tsx:201-206`; API policy resolvers). |
| 6 | **FALSE** | The gate is not shared by all live-capable routes; three routes bypass it (NG-02). |
| 7 | **PARTIAL** | UI sections exist, but live `pairRegistry` is the sample fixture and explanation status is conflated (NG-04, NG-13). |
| 8 | **PARTIAL** | Result is not cleared, but there is no independent explanation request/failure state (NG above). |
| 9 | **PARTIAL** | Onboarding/resume exists; Save recomputes instead of saving the displayed run (NG-11). |
| 10 | **PARTIAL** | URL query state and scroll work; mobile detail is not a separate route (`runs.tsx:145-201`). |
| 11 | **TRUE** | Evidence/provenance/freshness/explanation are persisted and rendered. |
| 12 | **TRUE** | Draft retention, Privy Google/email sign-in, and automatic resubmit exist (`policies.tsx:61-131`). |
| 13 | **TRUE** | Dirty marker and saved-value restore exist. |
| 14 | **PARTIAL** | Contextual editing exists; the advertised 3-step guided builder does not (NG-12). |
| 15 | **TRUE** | List/detail, sanitization, attribution, and link exist. |
| 16 | **TRUE** | Registry and candidate sections are separate. |
| 17 | **TRUE** | Seven required headings are ordered. |
| 18 | **TRUE** | Copy action, fallback, and warning exist. |
| 19 | **PARTIAL** | Payload works but is hand-duplicated, not schema-generated; response example is incomplete (NG-16). |
| 20 | **TRUE** | Page-memory credential input and corrected guidance exist. |
| 21 | **TRUE** | Skip link exists. |
| 22 | **TRUE** | Pathname navigation moves focus to `h1`. |
| 23 | **TRUE** | Three non-color shapes exist. |
| 24 | **TRUE** | Exact token set is present. |
| 25 | **TRUE** | Button typography matches. |
| 26 | **TRUE** | Status recipe matches. |
| 27 | **TRUE** | Wrapping rule exists. |
| 28 | **TRUE** | Required gutter boundaries exist. |
| 29 | **TRUE** | Transition/focus/reduced-motion system exists, subject to NG-14 for the pressed transform. |
| 30 | **FALSE** | Legal facts cause links to unregistered routes; the claimed publication transition is not implemented (NG-10). |
| 31 | **TRUE** | Full footer disclosure exists. |
| 32 | **FALSE** | The table replaced original gap 32 (the broad live region) with a different “shared gate” story. The original live-region gap is only partial (no concise dedicated live region), and the shared-gate claim itself is false (NG-02). |

**Closure-table result:** 22 TRUE, 6 PARTIAL, 4 FALSE. The table’s “All 32 are now closed” conclusion is false.

---

## Final honest verdict

The frontend is **materially improved but not complete against `FRONTEND_SPEC.md`**. The design-system work, desktop/mobile navigation, exact tokens, accessibility basics, footer disclosure, session ledger, policy ownership/versioning, and much of the evidence UI are genuine fixes. Nevertheless, the headline Landing assessment is broken by a required-field regression, three live-capable endpoints bypass the supposed shared access gate, live results misidentify the pair registry as a sample fixture, Check can relabel/mix result contexts, Sources does not preserve a real originating-run path, legal publication produces dead links, and several “closed” behaviors are only superficial markup or label changes. Passing 208 source-oriented tests, typecheck, lint, and build does not establish those runtime contracts. The frontend should be called **partial, not conformant**; the 18 new gaps and the 8 partial/2 false original closure rows require another implementation-and-runtime-verification pass.
