# Sentry frontend compliance audit

> **Historical audit snapshot — 2026-12-14. Not the current implementation. The findings were subsequently closed; see `SPEC_AUDIT.md` and `AUDIT.md`. Privy Google/email authentication and the current Vercel/Supabase runtime post-date this audit.**

> **Current-status note (2026-12-16):** This file is a dated research/audit record, not the live product-status source of truth. Production now uses Privy Google/email authentication, Supabase Postgres, published privacy/terms notices, and enabled live Centaur evidence. CoinGecko has a production API key, but its importer remains disabled until the operator separately records commercial-terms acceptance, enables the importer, and configures the approved exchange allowlist. See README.md, AUDIT.md, and SPEC_AUDIT.md for current status.


**Audit date:** 2026-12-14  
**Specification:** `FRONTEND_SPEC.md` (read in full)  
**Scope:** the files listed in the audit request, plus the route map and directly relevant API/repository files needed to verify §12a claims.  
**Method:** read-only source audit. No repository file was edited other than this report. The shipped test suite was also run: **41 files / 148 tests passed**. This does not establish browser-level WCAG conformance.

## Summary

| Severity | Count |
|---|---:|
| BLOCKER | 10 |
| MAJOR | 17 |
| MINOR | 5 |
| **Total** | **32** |

The frontend is **not materially complete against the specification**. The strongest implemented areas are the approved landing copy, the five route/destination membership, session-only anonymous run storage, basic result/check/freshness rendering, reduced-motion fallback for Gate Trace, and the supplied brand assets. The largest deficiencies are the desktop Gate Rail, policy selection and save flows, evidence presentation, Sources' actual ledger/list/detail behavior, credential copy behavior, and accessibility/focus behavior.

### Severity definitions used

- **BLOCKER:** a spec-mandated behavior is absent or wrong.
- **MAJOR:** the behavior is present but incomplete, materially drifted, or only partially implemented.
- **MINOR:** cosmetic or small-copy drift.

---

## Numbered gap list

### 1. Landing has no separate live Centaur branch or honest unavailable/fallback branch
- **Spec:** §5 Landing — “The live branch must be backed by the actual check pathway. The default demo path uses clearly labeled synthetic `SAMPLE DATA` fixtures and the real deterministic evaluator; no canned verdict. The separate `LIVE CENTAUR` path is available only after access/terms are confirmed and must report unavailable status/fallback otherwise.” Also §2: “The public demo offers two strictly separated modes.”
- **Code:** `app/routes/home.tsx:8` renders only `Gate Sequence · SAMPLE DATA`; there is no live control, access/terms state, unavailable state, or fallback state anywhere in the landing component.
- **Severity:** **BLOCKER**
- **Minimal fix:** Add a second explicit landing branch for `LIVE CENTAUR`, gated by confirmed access/terms, and render the server's actual unavailable status plus configured fallback. Keep it separate from the fixture branch.

### 2. Landing reading order omits required explanatory sections
- **Spec:** §5 Landing — “Reading order: symbol-only logo/nav → hero heading/copy → primary and secondary CTA → interactive decision branch → evidence/provenance explanation → how the gate works → security/advisory boundary → closing CTA/footer.”
- **Code:** `app/routes/home.tsx:8` contains the hero and one combined “Evidence first. Decisions explainable.” panel, then ends. It has no distinct “how the gate works” section and no closing landing CTA beyond the global footer.
- **Severity:** **MAJOR**
- **Minimal fix:** Add distinct, ordered sections for provenance/evidence, the four-stage gate explanation, the advisory/security boundary, and a closing `Try the demo` CTA before the footer.

### 3. Desktop Gate Rail is a horizontal header, not a persistent vertical spine
- **Spec:** §3 — “**Desktop:** persistent text-first vertical spine with destinations `Check`, `Runs`, `Policies`, `Sources`… Integrate must be present in the rail's destination list.” §5 composition describes a Decision Rail identity.
- **Code:** `app/components/AppShell.tsx:3` renders the rail as a sticky horizontal `<header>`; `app/styles/app.css:1` defines `.rail-inner` as `display:flex` and `.nav` as a horizontal flex row. No desktop vertical-rail rule exists.
- **Severity:** **BLOCKER**
- **Minimal fix:** At the desktop breakpoint, lay out the rail as a persistent text-first vertical spine while retaining all five links and normal link behavior.

### 4. Mobile active navigation does not use text-weight change
- **Spec:** §3 — “Active state is indicated by text weight plus a connected rule/marker, not color alone.”
- **Code:** `app/styles/app.css:1` gives every `.nav a` `font-weight:600`; `.nav a.active` changes color and adds a bottom border but does not change font weight.
- **Severity:** **MAJOR**
- **Minimal fix:** Set a distinct active font weight while retaining the connected border/marker.

### 5. Check has no policy control or policy selection
- **Spec:** §2 primary flow — “select a policy / use an explicitly selected policy.” §5 Check requires intent **and policy controls**; §7 Check state includes the policy used.
- **Code:** `app/routes/check.tsx:17` contains intent fields only. Its request body has no `policyId`; `app/routes/api.checks.sample.ts:2` always uses the server's `samplePolicy`.
- **Severity:** **BLOCKER**
- **Minimal fix:** Load an explicitly selected policy (anonymous sample policy or an owned saved policy), render its selection in the controls, and send `policyId` to the assessment endpoint.

### 6. LIVE CENTAUR can be called without account/licence/terms confirmation
- **Spec:** §2 — live mode is “only after the required account/licence/terms are confirmed.” §12b says live mode also requires credentials and enablement.
- **Code:** `app/routes/check.tsx:17` exposes `LIVE CENTAUR` to every visitor and posts directly to `/api/checks/live`. `app/routes/api.checks.live.ts:7-14` performs no account, scope, or terms confirmation check; it merely follows `CENTAUR_LIVE_ENABLED`.
- **Severity:** **BLOCKER**
- **Minimal fix:** Server-enforce the access/licence/terms predicate on `/api/checks/live`; hide or disable the live UI until that server-confirmed state exists, and show the real unavailable/fallback state otherwise.

### 7. Completed Check omits authoritative evidence, pair-registry, and explanation data
- **Spec:** §6 — the response shown by the UI must include `pairRegistry`, permitted `evidence` with attribution/link/timestamp, `freshness`, and optional `explanation`. §5 Check requires “source references/attribution when permitted, evidence timestamps and age, fallback applied, and optional AI explanation.”
- **Code:** `app/routes/check.tsx:17` renders only the verdict, a four-label Gate Trace, check table, and freshness. It never reads `result.evidence` or `result.pairRegistry` and never renders `result.explanation`. `app/components/Verdict.tsx:2-3` likewise render only verdict/checks.
- **Severity:** **BLOCKER**
- **Minimal fix:** Add an Evidence section from `result.evidence` (including attribution, original URL, and source time), a distinct pair-registry version/review block, and a separate explanation block with `Explanation unavailable` when applicable.

### 8. AI-failure preservation contract is absent
- **Spec:** §5 Check — “AI failure leaves deterministic verdict, checks and evidence visible, with explanation state `Explanation unavailable`.” §7: “verdict and evidence remain.”
- **Code:** `app/routes/check.tsx:17` has no explanation UI or request state. `app/routes/check.tsx:15` clears the entire result with `setResult(null)` before every request, so there is no implemented path that preserves a deterministic result while an explanation fails.
- **Severity:** **MAJOR**
- **Minimal fix:** Model explanation independently from the deterministic result; on explanation failure, keep verdict/checks/evidence mounted and render exactly `Explanation unavailable` in the explanation section.

### 9. There is no Save run action or account-onboarding handoff
- **Spec:** §3/§7 — “Save run/policy | click | account onboarding if anonymous, then server persistence… resume intended action after successful onboarding.” §2 says saving runs requires account onboarding.
- **Code:** `app/routes/check.tsx:17` has no Save run control. `app/routes/runs.tsx:14-96` reads/deletes records but exposes no save action. The only Privy Google/email sign-in control on Runs appears inside the 401 error region (`app/routes/runs.tsx:71`).
- **Severity:** **BLOCKER**
- **Minimal fix:** Add `Save run` to a completed result, explain why authentication is needed, start Google onboarding, and resume saving the intended result after successful authentication.

### 10. Runs detail is not URL-addressable and mobile is not a list-to-detail route
- **Spec:** §3 — “Back to list keeps filters and list position”; “selected run and filters should be URL-addressable when there is a safe, shareable route.” §5 Runs — “Mobile: list route → detail route; Back restores filters and scroll position.”
- **Code:** `app/routes/runs.tsx:20` stores selection only in React state and `app/routes/runs.tsx:67` filters only in React state. There are no run-detail URLs, query parameters, or scroll restoration logic.
- **Severity:** **MAJOR**
- **Minimal fix:** Use URL parameters for selected run and filters and implement a mobile detail route that links back to the list while preserving filters/scroll position.

### 11. Runs detail omits evidence and provenance
- **Spec:** §5 Runs — “selected run opens its verdict and evidence detail.”
- **Code:** `app/routes/runs.tsx:89-93` renders ID, policy version, fallback, and check outcomes only. It does not render the run's evidence.
- **Severity:** **MAJOR**
- **Minimal fix:** Render the stored result's evidence, attribution/original links, timestamps/age, pair-registry provenance, and explanation state in the detail view.

### 12. Policies has no onboarding control or intended-action resume
- **Spec:** §3/§7 — saving a policy must request account onboarding and resume the intended action. §5 Policies — “Account onboarding is required to save.”
- **Code:** `app/routes/policies.tsx:38-42` handles a 401 by setting only the text `Sign in to save policies.`; the component imports no `GoogleSignIn` and provides no sign-in control. Therefore an anonymous visitor cannot start onboarding from this screen.
- **Severity:** **BLOCKER**
- **Minimal fix:** Render the Google onboarding control at the point of save/401, retain the draft, and resubmit the same intended policy after authentication.

### 13. Policy edits are not visibly marked unsaved
- **Spec:** §7 — “Policy fallback editor | change selection/value | unsaved policy draft | visibly mark unsaved | cancel restores saved value; save error preserves edits.”
- **Code:** `app/routes/policies.tsx:116-149` updates state with no dirty flag or unsaved indicator. `Cancel edit` calls `resetForm` (`app/routes/policies.tsx:80-91,149`), discarding the edit rather than restoring the currently selected saved policy into the form.
- **Severity:** **MAJOR**
- **Minimal fix:** Track dirty state, display an `Unsaved changes` marker, and make Cancel restore the saved policy's values (or clearly cancel the entire edit with an explicit warning, if that is the intended product behavior).

### 14. Policies is not a guided builder and has no selected-rule contextual explanation
- **Spec:** §5 Policies — “First saved policy opens a short guided builder… After creation, edits use ordered Rule Sheet rows; selected rule’s explanation and controls appear in context.”
- **Code:** `app/routes/policies.tsx:124-150` renders one long checkbox form, not a guided first-save flow. The Rule Sheet (`app/routes/policies.tsx:153-165`) is a read-only summary; there is no selected-rule explanation or contextual controls.
- **Severity:** **MAJOR**
- **Minimal fix:** Add a short first-save guided flow; in edit mode, make each Rule Sheet row selectable and render that rule's explanation and controls in context.

### 15. Sources is a status page, not a source list/detail Evidence Ledger
- **Spec:** §5 Sources — “Use a source list and selected detail on desktop; list → source detail with Back on mobile.” “Show Centaur source content only when permitted, sanitized, attributed and paired with the original source link.”
- **Code:** `app/routes/sources.tsx:35-58` renders a status/count panel and a static sample paragraph. It renders no source list, selectable source detail, sanitized source content, attribution, or original source link. The API route that can resolve an evidence reference is not connected to this UI.
- **Severity:** **BLOCKER**
- **Minimal fix:** Fetch and render permitted references, provide selectable list/detail views, sanitize content, and pair each item with attribution and its original link; use a mobile detail route with Back.

### 16. Sources omits Sentry registry and CoinGecko candidate provenance
- **Spec:** §5 Sources — “separately show Sentry pair-registry provenance as configuration data”; provider-derived candidate data must be attributed/linked to CoinGecko and labeled candidate source, not proof of venue availability or trade safety.
- **Code:** `app/routes/sources.tsx:35-58` contains no pair-registry version/review status and no candidate-source section.
- **Severity:** **MAJOR**
- **Minimal fix:** Add a separate configuration-provenance panel for the Sentry registry and, when candidate data is shown, a separately labeled CoinGecko-attributed candidate panel with its required link.

### 17. Integrate's ordered steps and onboarding step do not follow the spec
- **Spec:** §5 Integrate — “Ordered steps: explain advisory boundary → account onboarding → create named agent → issue credential once → show copyable example request/response → non-executing test → manage/revoke credential.”
- **Code:** `app/routes/integrate.tsx:90-120` renders create agent first, manage credentials second, example third, and test fourth; the advisory boundary is a separate second panel. The sign-in control appears only in that second panel (`line 120`), while creation itself simply receives a 401 message.
- **Severity:** **MAJOR**
- **Minimal fix:** Reorder the UI into the specified numbered sequence, with advisory boundary and onboarding first, then a resumable create step.

### 18. Newly issued credential has no copy action
- **Spec:** §2 — credential lifecycle includes one-time reveal. §5 Integrate — “Credential is shown only at creation, with copy action and warning to store securely.”
- **Code:** `app/routes/integrate.tsx:101` displays the credential in `<pre>` with “Copy this credential now,” but provides no copy button/clipboard behavior. It also says “only its hash is stored” (`line 95`) but does not warn the user to store the secret securely.
- **Severity:** **BLOCKER**
- **Minimal fix:** Add an accessible `Copy credential` button using the Clipboard API (with an error/fallback state) and an explicit secure-storage warning.

### 19. Integrate request example is not real-schema and is not marked illustrative
- **Spec:** §5 Integrate — “Request example must be generated from the real API schema or unmistakably marked illustrative until schema is finalized.”
- **Code:** `app/routes/integrate.tsx:5` uses `https://your-host`, `your-policy-id`, and `intent:{...}`. It is neither generated from the real schema nor labeled “illustrative.”
- **Severity:** **MAJOR**
- **Minimal fix:** Generate the example from the actual request contract (including a valid inert intent), or label the current example unmistakably as illustrative.

### 20. The Integrate test cannot use a pasted credential and its missing-credential guidance is inaccurate
- **Spec:** §5 Integrate — credential/test flow; §12a says the test uses the issued credential. §7 says failed requests preserve safe setup state.
- **Code:** `app/routes/integrate.tsx:62` says “Create or paste a credential,” but the page has no credential input/paste field; `credential` exists only in React state after creation (`lines 10-11,45`). A reload loses it and makes the test unavailable.
- **Severity:** **MAJOR**
- **Minimal fix:** Either add a credential input (never persisted) for testing, or change the guidance and support only the in-page newly issued credential while retaining safe setup state.

### 21. No skip link exists
- **Spec:** §9 — “Semantic landmarks, one `h1` per route, descriptive headings, visible keyboard focus and logical DOM/focus order.” The requested audit explicitly requires skip-link verification; the shell contains `main id="main"` but no route to it.
- **Code:** `app/components/AppShell.tsx:3` has no skip link; `app/styles/app.css` has no skip-link rule.
- **Severity:** **MAJOR**
- **Minimal fix:** Add a visually hidden-until-focused `Skip to main content` link as the first focusable shell element targeting `#main`.

### 22. Focus is not managed after route navigation
- **Spec:** §7 Motion — “Route content: opacity transition 120ms; focus moves to new route heading after navigation.” §9 requires logical focus order.
- **Code:** `app/components/AppShell.tsx:3` renders the route outlet without a heading ref or navigation focus manager; no route module performs heading focus management.
- **Severity:** **MAJOR**
- **Minimal fix:** On route transition, move focus to the new route's `h1` (with `tabIndex={-1}` if necessary), without trapping focus.

### 23. Verdict colors lack the required non-color shape/position cue
- **Spec:** §4 — “Verdict colors… always paired with the written word and a non-color shape/position cue.” §9 — “ALLOW/HOLD/BLOCK uses text plus shape/position cue, not color alone.”
- **Code:** `app/components/Verdict.tsx:2` renders the same generic bordered `.status` chip for every verdict; CSS only changes `.allow`, `.hold`, and `.block` colors (`app/styles/app.css:1`). No unique icon, shape, or position cue distinguishes outcomes.
- **Severity:** **MAJOR**
- **Minimal fix:** Add distinct decorative/accessible outcome cues (for example a unique shape or position) while retaining the written outcome.

### 24. Exact Clearance token set is incomplete and drifts
- **Spec:** §4 gives the exact `:root` token set, including `--space-1`…`--space-6`, `--duration-fast`, `--duration-base`, `--duration-page`, `--ease-out`, and six layer tokens.
- **Code:** `app/styles/app.css:1` renames spacing to `--s1`…`--s6`, writes `--surface:#fff` rather than `#FFFFFF`, and omits all duration, easing, and layer tokens.
- **Severity:** **MAJOR**
- **Minimal fix:** Add the exact token names/values from §4 and update usages to them; keep `#FFFFFF` as the literal surface value.

### 25. Primary and secondary button typography does not match the recipe
- **Spec:** §4 — primary: `font:600 14px/1.2 var(--font-sans)`; secondary: `font:600 14px/1.2 var(--font-sans)`.
- **Code:** `app/styles/app.css:1` sets buttons to `font-weight:600` but no `font-size:14px` or `line-height:1.2`; the global `button{font:inherit}` makes buttons inherit the surrounding size.
- **Severity:** **MINOR**
- **Minimal fix:** Apply `font:600 14px/1.2 var(--font-sans)` to the primary and secondary button recipes.

### 26. Status chip recipe is incomplete
- **Spec:** §4 — `display:inline-flex; align-items:center; gap:8px; min-height:28px; padding:4px 8px; border:1px solid currentColor; border-radius:4px; font:600 12px/1.2 var(--font-data); letter-spacing:.04em`.
- **Code:** `app/styles/app.css:1` has padding, border, radius, and font family/weight/size, but omits inline-flex, alignment, gap, minimum height, explicit line height, and the specified letter spacing.
- **Severity:** **MINOR**
- **Minimal fix:** Add the omitted declarations to `.status`.

### 27. Data values lack the required wrapping rule
- **Spec:** §4 — “Data value | `font-family:var(--font-data); font-variant-numeric:tabular-nums; overflow-wrap:anywhere`.”
- **Code:** `app/styles/app.css:1` applies the font and tabular numerals to `.mono` but has no `overflow-wrap:anywhere` rule for data values.
- **Severity:** **MINOR**
- **Minimal fix:** Add `overflow-wrap:anywhere` to the data-value recipe (`.mono` and equivalent data classes).

### 28. Responsive gutters and breakpoints do not match §8
- **Spec:** §4 — “24px desktop side padding, 16px small-screen padding”; §8 specifies 16px gutters below 480px, **20px gutters from 480–767px**, and 24–32px desktop gutters.
- **Code:** `app/styles/app.css:1` uses `width:min(calc(100% - 32px),...)` at every viewport, which means 16px gutters everywhere. The only small breakpoint is `max-width:640px`, not the specified 480/768 boundaries.
- **Severity:** **MAJOR**
- **Minimal fix:** Implement 16px below 480px, 20px from 480px, and 24px/32px at the specified desktop ranges using explicit media queries and content-wrapper widths.

### 29. The required shared transition/route transition system is absent
- **Spec:** §7 — “Shared short transition: 120ms. Base state transition: 160ms”; “Route content: opacity transition 120ms; focus moves to new route heading after navigation.” Gate 6 requires “Restrained, event-driven motion.”
- **Code:** `app/styles/app.css` contains no non-reduced-motion `transition` declaration and no route-content opacity transition. The only `transition` text is in reduced-motion overrides (`lines 1 and 3`).
- **Severity:** **MAJOR**
- **Minimal fix:** Add the approved 120ms route-opacity transition and the intended base/feedback transitions using `--duration-fast`, `--duration-base`, and `--ease-out`, without delaying content or verdict.

### 30. Privacy notice is publicly routed before its legal publication prerequisites are met
- **Spec:** §12b — “The privacy notice cannot be published until the operator supplies the legal name, address, privacy contact, processors, transfer locations, and effective date.” §5 Footer says privacy/terms links only “when published.”
- **Code:** `app/routes/privacy.tsx:1` is publicly routed (`app/routes.ts:4`) and linked in the footer (`app/components/AppShell.tsx:3`); its content says the required facts are not present. `app/routes/terms.tsx:1` is also publicly routed/linked.
- **Severity:** **BLOCKER**
- **Minimal fix:** Do not publish/link the privacy notice until the required operator/legal facts are supplied. If legal approval permits the current working terms page, distinguish that clearly from a published privacy notice.

### 31. Full advisory disclosure is not present in the footer
- **Spec:** §2 — “Show a concise version beside Check and Integrate actions and the full boundary near results/footer.”
- **Code:** `app/components/AppShell.tsx:3` footer contains logo, navigation, and `Try the demo`, but no advisory/disclosure copy. The full disclosure appears on Landing (`app/routes/home.tsx:8`), Check (`app/routes/check.tsx:17`), Integrate (`app/routes/integrate.tsx:120`), and Terms (`app/routes/terms.tsx:1`), not the footer.
- **Severity:** **MINOR**
- **Minimal fix:** Add the approved full advisory boundary text to the quiet reference footer (or an immediately adjacent footer disclosure) without adding marketing claims.

### 32. Check's live region is too broad for concise async announcements
- **Spec:** §4 — “Error/status region | inline text plus semantic icon/label, `aria-live="polite"` for async state.” §9 — “Async state uses concise polite announcements.”
- **Code:** `app/routes/check.tsx:17` places `aria-live="polite"` on the entire `.result-column`, which contains the verdict, trace, full rule table, and freshness. Updating the result can therefore cause a large region to be announced rather than a concise state message.
- **Severity:** **MINOR**
- **Minimal fix:** Move the polite live region to a small dedicated pending/result-status element and remove `aria-live` from the full result container.

---

## Motion / animation analysis

### Is motion required or forbidden?

**Motion is required, not forbidden.** The relevant normative language is explicit:

- Gate 6 approval, §1: “Restrained, event-driven motion and reduced-motion support. Approved signature moment: Gate Trace illuminates intent → evidence → policy → verdict once after a completed check; verdict is already visible; reduced-motion state is a static highlight.”
- Project fingerprint, §1: “Motion character: Brief, interruptible state feedback; reading and controls remain still. Gate Trace occurs only after a completed decision.”
- §7: “Gate Trace: after result is fully available, line/highlight runs in order intent → evidence → policy → verdict once… Reduced-motion preference: no positional animation; show a static connected highlight.”
- §7 also requires the 120ms/160ms shared transition timings and the specified easing.

Therefore the belief that there should be “no animation at all” conflicts with the approved specification. The correct audit question is whether the implemented motion is restrained, event-driven, non-blocking, one-pass, and reduced-motion equivalent.

### Complete CSS motion inventory in `app/styles/app.css`

The stylesheet is minified into seven physical lines; references below use those physical line numbers.

| File:line | Inventory item | What it does | Conformance |
|---|---|---|---|
| `app/styles/app.css:1` | `@media (prefers-reduced-motion:reduce)` | Sets `animation:none!important`, `transition:none!important`, `scroll-behavior:auto!important` for every element. | **Conforms** for disabling motion. |
| `app/styles/app.css:3` | `.btn:active, .btn.secondary:active, .segmented button:active { transform:translateY(1px) }` | Pressed-state positional feedback. | **Conforms** to the requirement for visible pressed state and does not block input. It is not reduced-motion-specific, but the global reduced-motion rule suppresses transitions/animations rather than the transform; this small pressed transform remains in reduced-motion mode. Acceptable under the stated “brief state feedback,” though it is positional motion. |
| `app/styles/app.css:3` | Reduced-motion `animation-duration:.01ms!important; animation-iteration-count:1!important; transition-duration:.01ms!important` | Near-zero durations and one iteration. | **Conforms** as a reduced-motion fallback, although it conflicts stylistically with the stronger `animation:none` rule at line 1; the line-5 specific rule also disables the Gate Trace animation. |
| `app/styles/app.css:5` | `@keyframes gate-trace-once` | Changes `border-color` from `--border` to `--action-primary`. | **Partially conforms.** It is a highlight and does not move content, but it does not implement a connected line/highlight running through the sequence as clearly as the four-stage trace requires. |
| `app/styles/app.css:5` | `[data-motion="one-pass"] li { animation:gate-trace-once .24s ease-out both }` | Animates all four trace rows with staged delays. | **Partially conforms.** It occurs only in a completed result, does not delay the verdict, and is non-blocking. However, `.24s` and generic `ease-out` do not use the approved `--duration-fast:120ms`, `--duration-base:160ms`, or `--ease-out:cubic-bezier(.16,1,.3,1)` tokens. |
| `app/styles/app.css:5` | `li:nth-child(2) {animation-delay:.08s}` | Second-stage delay. | Conforms to ordered stages. |
| `app/styles/app.css:5` | `li:nth-child(3) {animation-delay:.16s}` | Third-stage delay. | Conforms to ordered stages. |
| `app/styles/app.css:5` | `li:nth-child(4) {animation-delay:.24s}` | Fourth-stage delay. | Conforms to ordered stages. |
| `app/styles/app.css:5` | Reduced-motion `[data-motion="one-pass"] li {animation:none!important; border-top:4px solid var(--action-primary)}` | Supplies a static connected highlight. | **Conforms** to the required static reduced-motion equivalent. |

**CSS transitions found:** there are **no ordinary transition declarations**. The only `transition` occurrences are the reduced-motion overrides at `app/styles/app.css:1` (`transition:none!important`) and `app/styles/app.css:3` (`transition-duration:.01ms!important`). Therefore the required 120ms route transition and 160ms base transition are absent.

**CSS transforms found:** exactly one non-keyframe transform declaration, `transform:translateY(1px)` on pressed buttons at `app/styles/app.css:3`. No transform appears in the Gate Trace keyframes.

**CSS animations found:** one named keyframe animation (`gate-trace-once`) plus the reduced-motion `animation:none`/duration/iteration overrides. There are no other named animations, no infinite animations, and no progress/percentage animation.

### Implementation-level Gate Trace assessment

`app/routes/check.tsx:17` mounts the trace only inside `{result && ...}` and labels the list `data-motion="one-pass"`. The trace DOM order is Intent → Evidence → Policy → Verdict. It is non-blocking, and the verdict is rendered in the same completed-result update rather than being delayed. The reduced-motion static rule exists. These are substantive parts of the required behavior.

The gaps are that the trace's visible content is only four labels and does not connect to the evidence/policy records (the evidence itself is missing), its timing/easing drift from the approved tokens, and the absence of the required route/result transition system. The implementation is therefore **partially conformant, not nonconformant because animation exists**.

---

## §12a claim verification

| §12a claim | Finding |
|---|---|
| Anonymous runs are appended to a `sessionStorage` ledger, capped at 50. | **Verified.** `app/lib/session-runs.ts:9-10,45-54`; `app/routes/check.tsx:15` appends after success. The request payload/ledger entry never contains a policy or owner and is not written to the server. |
| `/runs` lists anonymous runs alongside account-scoped saved runs and marks the anonymous count. | **Verified in UI.** `app/routes/runs.tsx:22-24,66-87`. The count text is present. |
| Anonymous deletion uses no server call. | **Verified.** `app/routes/runs.tsx:45-54` branches to `removeSessionRun`. |
| Nothing anonymous is written to `localStorage`, a cookie, or the server. | **Qualified / wording is too broad.** The *ledger entry* is not written to localStorage, a cookie, or the server, and the implementation uses only `sessionStorage`. But the anonymous assessment input itself is sent to the Sentry server, as §2 requires for a server-side assessment. The document should say “the anonymous run ledger entry” rather than “Nothing anonymous,” to avoid implying that anonymous input never reaches the server. |
| Policies collect each enabled rule's value; Rule Sheet lists configured values; existing policy saves as a new version; server increments version; validation errors retain values; submit disabled during save. | **Verified in code.** `app/routes/policies.tsx:45-75,93-105,127-148,153-163`; `app/lib/persistence.ts:32,112` increments the version. The claim says “complete guided creation and editing,” but the UI is a flat form and lacks the selected-rule contextual editing required by §5, so “complete” overstates the §5 screen behavior (see gaps 13-14). |
| Integrate test posts a real inert intent to `POST /api/v1/evaluate` with `mode=agent`, issued credential, and owned policy; reports verdict/checks; explains missing setup and links to `/policies`; never executes a trade. | **Mostly verified.** `app/routes/integrate.tsx:59-88,109-118`; `app/routes/api.v1.evaluate.ts:7-26` authenticates the bearer credential and owner-scoped policy, and the endpoint evaluates inert intent only. Qualification: the UI has no credential paste field despite saying “paste,” and after creation it uses the in-memory issued credential; the no-policy path has a `/policies` link, but the no-credential path does not (see gap 20). |
| Better Auth is mounted at `basePath=/auth`, matching `auth/*`; sign-in, callback, and session endpoints resolve under `/auth/*`. | **Verified in configured code.** `app/lib/auth-base.ts:7`; `app/lib/auth-postgres.server.ts:35`; `app/routes.ts:6`; `app/components/GoogleSignIn.tsx:19-29` posts to `/auth/sign-in/social` and sends `/auth/callback/google`-compatible callback configuration through Better Auth. |

---

## SPEC CONFORMS

The following were verified as correct or substantially correct:

1. **Approved landing copy is exact.** `app/routes/home.tsx:8` renders `Check the trade before your agent does.` and the exact approved supporting paragraph.
2. **Approved CTAs and outcome labels are present.** Landing uses `Try the demo` and `Connect an agent`; verdict components use `ALLOW`, `HOLD`, and `BLOCK`.
3. **Five destination membership is correct.** `app/components/AppShell.tsx:2` includes Check, Runs, Policies, Sources, and Integrate in both the rail and footer.
4. **Public routing is correct in broad shape.** Landing, Check, Runs, Policies, Sources, and Integrate are routes; account-gated API operations return 401 rather than exposing private data.
5. **One `h1` and semantic landmarks are present on the audited routes.** Each audited screen has one top-level heading; the shell provides `header`, `nav`, `main`, and `footer` landmarks.
6. **Visible keyboard focus exists.** `app/styles/app.css:3` provides a 2px action-color focus outline with 2px offset for buttons, links, inputs, and selects.
7. **Controls have accessible names and keyboard-operable native elements.** Navigation uses real links; form actions use buttons; input fields have associated labels.
8. **Sample and live labels are separated.** `app/routes/check.tsx:17` uses `SAMPLE DATA` and `LIVE CENTAUR`; sample and live APIs use separate routes. The missing terms/access enforcement is a gap, but fixture evidence is not directly routed through the live endpoint.
9. **The deterministic sample evaluator is real.** `app/routes/api.checks.sample.ts:1-2` calls `evaluate` with `sampleEvidence` and `samplePolicy`; it does not return a canned verdict.
10. **Freshness and fallback are shown.** `app/routes/check.tsx:17` renders `result.freshness.state`, age when present, and `fallbackApplied`.
11. **Duplicate Check submission is prevented.** `app/routes/check.tsx:15,17` checks `pending`, disables the control, and compares request IDs before applying a response.
12. **Check input is preserved in session storage.** `app/routes/check.tsx:13-14` restores intent/result for the browser session and retains edited fields on failure.
13. **The anonymous session ledger behavior is correctly implemented and bounded.** `app/lib/session-runs.ts` uses only `sessionStorage`, caps at 50, validates entries, and supports removal/clear.
14. **Policy rules are not silently pre-enabled.** `app/routes/policies.tsx:45-54` enables each rule only from explicit UI state, and new policies default only the approved unresolved-evidence fallback to HOLD.
15. **Policy server update creates a new version.** `app/lib/persistence.ts:32,112` increments the persisted version for both in-memory and D1 repositories.
16. **Policy save errors preserve the entered form.** `app/routes/policies.tsx:68,71-75` displays errors without resetting the form, and the button is disabled while saving.
17. **Policy deletion and run deletion confirm before deletion.** `app/routes/policies.tsx:107-114` and `app/routes/runs.tsx:45-64` use confirmation and retain the item on server failure.
18. **The agent endpoint authenticates and enforces owner-scoped policy access.** `app/routes/api.v1.evaluate.ts:8-25` validates the bearer credential and requires a policy owned by that credential.
19. **The agent test is non-executing.** It sends inert FIX assessment data to `/api/v1/evaluate`; no venue/order endpoint is called.
20. **One-time credential storage is implemented server-side.** `app/routes/api.agents.ts:6` returns plaintext only on creation and persists a hash; the UI does not fetch or redisplay it later.
21. **The supplied hero image is used without crop, gradient, or recolor.** `app/routes/home.tsx:8` uses `/assets/hero-image.jpg`; `app/styles/app.css:1,3` uses `object-fit:contain` and proportional `aspect-ratio:16/9`, with a canvas fallback.
22. **The supplied logo and favicon are used.** `app/components/AppShell.tsx:3` uses `/assets/sentry-logo.png`; `app/root.tsx:5-8` links `/assets/sentry-favicon.png`.
23. **The visible brand mark is symbol-only.** No rendered text wordmark/logo appears in the header or footer; the word “Sentry” in prose and the link's accessible name is not a visual wordmark.
24. **The hero SVG is decorative and hidden from assistive technology.** `app/routes/home.tsx:8` uses `aria-hidden="true"`.
25. **The hero background is landing-only.** The image/linework classes occur only in `app/routes/home.tsx` and `app/styles/app.css`.
26. **Motion does not block input or delay the verdict.** The Gate Trace is mounted only with a completed result, and the verdict is present in the same result render.
27. **Reduced motion has a static Gate Trace equivalent.** `app/styles/app.css:5` disables the animation and applies a static 4px connected border.
28. **The landing hero uses the specified desktop grid and gap.** `app/styles/app.css:1` uses `minmax(0,1.1fr) minmax(360px,.9fr)` and `gap:48px`; it stacks at `max-width:1023px`.
29. **The Check workbench uses the specified desktop grid.** `app/styles/app.css:1` uses `minmax(300px,.8fr) minmax(0,1.2fr)` and stacks at `max-width:1023px`.
30. **The exact core palette values are present.** Canvas, surface, secondary surface, text, border, action, and three semantic verdict colors match §4 (`--surface` differs only in shorthand spelling `#fff`).
31. **The six-pixel radius and specified font stacks are present.** `app/styles/app.css:1` uses `6px`, the approved system sans stack, and the approved mono stack.
32. **Buttons and inputs meet the 44px minimum target.** Primary buttons are 48px high, secondary buttons 44px high, and inputs/selects 44px high.
33. **Status text is always present for outcomes.** Verdict and rule outcomes render textual labels, not color-only output, even though the additional shape/position cue is missing.
34. **The advisory boundary is clearly stated in Check and Integrate.** Both screens state that Sentry is advisory, does not place/execute orders, and the calling agent/operator decides whether to act.
35. **The route map includes the required destination routes and privacy/terms.** `app/routes.ts:3-6` registers all required screens.
36. **Normal browser navigation is used.** The shell uses `Link`/`NavLink`; no custom router or link-click interception prevents normal back/refresh behavior.
37. **The implementation contains no invented performance, win-rate, savings, testimonial, or volume claims.**
