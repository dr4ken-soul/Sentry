# Sentry — Frontend Specification

## 1. Project and approval record

- **Product:** Sentry
- **Document status:** Specification for user review. Approved Gate 0–8 and subsequent product decisions are recorded below; genuinely unmade product/implementation decisions remain itemized in §12.
- **Target:** Responsive browser application plus a server-side HTTP evaluation endpoint.
- **Repository:** User-provided public repository at [github.com/dr4ken-soul/Sentry](https://github.com/dr4ken-soul/Sentry). The reviewed root contains `assets/`; no application code was observed. No code, package installation, account creation, service connection, or deployment is authorized by this document.
- **Name note:** “Sentry” is the selected name. Trademark/domain availability has not been checked.

### Approved gate decisions

| Gate | Approved decision |
|---|---|
| 0 — Identity and dials | Sentry; “Decision Rail” identity; responsive web app plus HTTP integration; paper/sample assessment and advisory gate for external agents; no order placement, custody or funds held; evidence-first fingerprint; DESIGN_VARIANCE 7/10, MOTION_INTENSITY 3/10, VISUAL_DENSITY 6/10. |
| 1 — Product and success | Agent builders/operators assess proposed trades before their own agent decides whether to act. Both workbench and HTTP flow. Outcome is ALLOW / HOLD / BLOCK with check-by-check explanation, linked Centaur evidence and freshness. Advisory only, no guarantees. Stale/unavailable-data behavior is configurable per policy. Public judge demo works without account; account required for saved integrations/persistence. |
| 2 — Platform | Responsive browser app, server-side HTTP evaluation endpoint, full key workflows on phones, Gate Rail navigation, open public demo, authenticated external-agent requests. No native app. |
| 3 — IA and copy | Landing page first. Five destinations: Check, Runs, Policies, Sources and Integrate. Anonymous sample demo requires no account; anonymous results only live for the current session. Saving runs/policies or connecting an agent requires account onboarding. Server-side saved runs/policies persist until user deletion. Rules decide; AI explains cited evidence. Approved copy is recorded in §3. |
| 4 — Interaction contracts | Run Check immediately evaluates and never places an order. Preserve submitted input on retry. If AI fails, keep verdict and evidence. Each policy explicitly sets maximum Centaur evidence age and behavior when evidence is missing/too old; each run shows age and fallback applied. Agent connection requires onboarding, explains the gate, issues/revokes a per-agent credential, provides an example request and a non-executing test. Saved runs/policies persist until deleted by user. |
| 5 — Composition | Landing: Gate Sequence with an actual interactive/live decision branch, not a fabricated result. Check: Decision Bench. Runs: browse/detail Run Ledger. Sources: Evidence Ledger. Policies: guided creation then Rule Sheet editing; no invented default rules. Integrate: Protocol Bench. Footer: quiet reference footer and closing “Try the demo” CTA. |
| 6 — Visual/motion system | Clearance light palette; neutral sans plus tabular mono; compact rows and hairline structure; 6px corners; semantic verdict colors only with text labels. Restrained, event-driven motion and reduced-motion support. Approved signature moment: Gate Trace illuminates intent → evidence → policy → verdict once after a completed check; verdict is already visible; reduced-motion state is a static highlight. Approved layer order in §4. |
| 7 — Assets | Landing-only static atmospheric background with technical linework; medium is a static image plus SVG overlay. The user-supplied, already-reframed image is `assets/hero-image.jpg` in the [Sentry repository](https://github.com/dr4ken-soul/Sentry); use it as-is without further edits. Product proof is a real interactive assessment plus coded diagram. Use the supplied [symbol logo](https://github.com/dr4ken-soul/Sentry/blob/main/assets/sentry-logo.png) and [favicon](https://github.com/dr4ken-soul/Sentry/blob/main/assets/sentry-favicon.png) from [`assets/`](https://github.com/dr4ken-soul/Sentry/tree/main/assets); never add a Sentry wordmark. |
| 8 — Technical plan | React Router framework mode + Cloudflare Vite; Cloudflare Workers and D1; Better Auth and Google OAuth; optional server-side Gemini explainer only; Centaur live integration gated on permission/terms confirmation. No order execution/custody. Free-first Cloudflare posture is finite, not unlimited-free. An implementation and local toolchain now exist in this repository; production accounts, external permissions, and durable hosting remain gated. |

### Project identity fingerprint

- **Product promise:** A source-backed review layer for AI trading agents. Before an agent acts, it can submit a proposed trade intent and receive an explainable ALLOW / HOLD / BLOCK assessment based on relevant Centaur activity and the configured policy. Sentry does not place trades.
- **Audience:** Agent builders and operators. A judge is the first-time evaluator, not a separate primary persona.
- **Information rhythm:** Proposed intent → gate outcome → Centaur evidence → policy checks → explanation and next step.
- **Spatial logic:** The intent moves through a clear decision point; its evidence remains attached to that decision.
- **Typography character:** Readable product prose with compact, tabular treatment for timestamps, identifiers and data.
- **Material/image direction:** Light, calm surface; the selected low-contrast fabric image is landing-only atmosphere behind technical linework. Real data and the live decision branch are product proof.
- **Interaction signature:** Submit a sample or paper-mode intent, inspect the outcome, then open source evidence behind the assessment.
- **Motion character:** Brief, interruptible state feedback; reading and controls remain still. Gate Trace occurs only after a completed decision.
- **Distinctiveness:** “Decision Rail” is expressed by the linked sequence and evidence-to-verdict relationship, not a generic dashboard card grid.

## 2. User task, journey and content contract

### Primary flow

```text
Landing
  → Try the demo (no account)
  → Check: edit/submit a clearly labeled sample or paper-mode intent
  → select a policy / use an explicitly selected policy
  → server validates and requests permitted Centaur data
  → deterministic policy evaluation
  → ALLOW / HOLD / BLOCK + check outcomes + data freshness + source evidence
  → inspect source / retry / return to edit / connect an agent
```

**Live access status.** Confirmed 2026-12-15: the Centaur partner account and its data-display terms are confirmed, so the condition in this section is satisfied and live evidence is enabled. The rule below is unchanged and still governs when live evidence may be used: it is used only after the required account/licence/terms are confirmed.

The public demo offers two strictly separated modes: (1) a deterministic check over synthetic fixture evidence labeled `SAMPLE DATA`, where the evaluator computes the result (no canned verdict); and (2) a live Centaur assessment only after the required account/licence/terms are confirmed. Until live access exists, live mode shows the actual unavailable status and configured fallback. Never display or mix fixture evidence as live. The application remains advisory: an external caller decides whether to honor the result.

### Approved copy

- **Landing H1:** “Check the trade before your agent does.”
- **Landing supporting text:** “Sentry checks a proposed trade against your policy and available Centaur context. It returns a review for the calling agent. Sentry never places orders.”
- **Primary CTA:** “Try the demo” (the approved proposed copy “Run a sample check” may label the actual action within Check).
- **Secondary CTA:** “Connect an agent”.
- **Outcome labels:** `ALLOW`, `HOLD`, `BLOCK`.
- **Integration explanation:** Must state the gate is advisory and the calling agent, not Sentry, decides whether to act.
- **Working disclosure (pending qualified legal review):** “Sentry provides informational, advisory assessments only. It is not investment advice and does not guarantee safety, suitability, accuracy, or outcomes. Sentry does not place, route, or execute orders and does not hold funds or assets. Assessments depend on the submitted information, configured policy, available source data, and its freshness; results may be incomplete, delayed, or unavailable. The calling agent/operator independently decides whether to act and remains responsible for its decisions.” Show a concise version beside Check and Integrate actions and the full boundary near results/footer; it is an informational acknowledgement, not a waiver.

### Account and persistence behavior

- Landing and sample demo are public without login.
- Anonymous assessment state/results may exist only for the current browser session. Do not imply cross-device or durable history.
- Account onboarding is required when a user chooses to save runs/policies or connect an external agent. No forced account wall before trying the demo.
- Saved runs and policies are server-side and retained until the user deletes them, as approved. Deletion UX, deletion propagation, backups and legal retention boundaries require explicit implementation decisions.
- Connecting an agent requires an account, per-agent credential lifecycle (create/revoke), request example and non-executing test. Never show a credential again in full after creation; final credential format and storage design are technical decisions subject to security review.

## 3. Information architecture and route behavior

### Route map

```text
/
├── landing (public, first entry)
├── check (public sample flow; anonymous state is session-only)
├── runs (public explanation/sample state; account required for saved history)
├── policies (public explanation; account required to create/save policies)
├── sources (public explanation; live Centaur content only when permitted)
└── integrate (public documentation; account required for credential actions)
```

Implement these as React Router routes. Exact route slugs are an implementation detail; user-visible destination labels and five-destination membership are approved. The selected run/policy and filters should be URL-addressable when there is a safe, shareable route; private data must still be authorized server-side.

| Surface | Access | Direct link/refresh | Back/return behavior | State |
|---|---|---|---|---|
| Landing | Public | Loads without session | Normal browser history | No user data required |
| Check | Public sample; account for saved configuration | Reload keeps only current session if session storage is used; no promise of persistent anonymous results | Back returns to landing or previous app route | Preserve entered intent on retry; no hidden automatic trade execution |
| Runs | Public explainer/sample; private saved history requires account | Private records require server authorization | Back to list keeps filters and list position | Account runs persist until user deletes them |
| Policies | Public explanation; create/save requires account | Deep links must enforce owner access | Back retains unsaved form state where safe | Saved policies persist until user deletes them |
| Sources | Public shell; evidence gated by Centaur permission/availability | Original source reference only when permitted | Back to originating run when opened from a run | Source text is fetched on demand and not retained as durable evidence |
| Integrate | Public docs; credential operations require account | No secret in URL or browser storage | Return from onboarding to intended integration step | Per-agent credential actions are authenticated and auditable |

### Gate Rail navigation

- **Desktop:** persistent text-first vertical spine with destinations `Check`, `Runs`, `Policies`, `Sources`; `Integrate` is a clear secondary action from the rail/header and remains directly discoverable. Gate 3 approval includes all five destinations in the primary navigation; therefore Integrate must be present in the rail's destination list, not hidden in an overflow menu. The layout can visually distinguish it as a connection/setup destination without removing it.
- **Mobile:** compact horizontally scrollable section strip below the symbol-only Sentry logo. All five labels remain available without a menu-only access path. Active state is indicated by text weight plus a connected rule/marker, not color alone.
- Keep normal browser navigation, links, refresh, keyboard access and back behavior.

## 4. Visual system and exact design tokens

### Palette “Clearance”

```css
:root {
  --canvas: #F4F6F8;
  --surface: #FFFFFF;
  --surface-secondary: #EAF0F4;
  --text-primary: #14202B;
  --text-secondary: #4B5A68;
  --border: #D4DDE5;
  --action-primary: #315BEA;
  --verdict-allow: #166534;
  --verdict-hold: #8A5200;
  --verdict-block: #B42318;
  --radius-small: 6px;
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 24px;
  --space-6: 32px;
  --content-max: 1280px;
  --font-sans: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --font-data: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  --duration-fast: 120ms;
  --duration-base: 160ms;
  --duration-page: 120ms;
  --ease-out: cubic-bezier(.16, 1, .3, 1);
  --layer-content: 0;
  --layer-navigation: 20;
  --layer-popover: 40;
  --layer-modal-backdrop: 60;
  --layer-dialog: 70;
  --layer-status: 80;
}
```

- Canvas is light; surface hierarchy uses white and cool pale grey. Hairline borders define relationships. Corners are 6px. Shadows are reserved for overlays that require elevation; no generic repeated raised-card grid.
- Verdict colors are reserved for their semantic outcomes and always paired with the written word and a non-color shape/position cue.
- Use sans for prose/UI and tabular monospace for timestamps, IDs, values and request examples. Exact typeface package/source is intentionally not added; system stacks are the no-dependency fallback.
- Content measure: max 1280px with 24px desktop side padding, 16px small-screen padding; body prose max 68ch.
- Buttons: minimum 44px target; primary 48px height, 16px horizontal padding; secondary 44px height. Inputs minimum 44px.

### Shared component recipes (vanilla CSS equivalents)

| Component | Concrete style recipe | State/behavior |
|---|---|---|
| App shell | `min-height:100dvh; background:var(--canvas); color:var(--text-primary); font-family:var(--font-sans)` | no horizontal overflow |
| Content wrapper | `width:min(calc(100% - 32px), var(--content-max)); margin-inline:auto` | at ≥768px horizontal gutters 24px; ≥1200px 32px |
| Panel/section | `background:var(--surface); border:1px solid var(--border); border-radius:var(--radius-small)` | use only for a meaningful grouped surface, not every item |
| Row | `min-height:56px; display:grid; align-items:center; border-bottom:1px solid var(--border); padding:12px 16px` | selected row uses pale surface tint + marker; focus visible |
| Primary button | `min-height:48px; padding:0 20px; border:0; border-radius:6px; background:var(--action-primary); color:#fff; font:600 14px/1.2 var(--font-sans)` | hover darken within same semantic role; focus 2px outline with 2px offset; disabled opacity and explanatory reason |
| Secondary button | `min-height:44px; padding:0 16px; border:1px solid var(--border); border-radius:6px; background:var(--surface); color:var(--text-primary); font:600 14px/1.2 var(--font-sans)` | visible hover/focus/pressed state |
| Status chip | `display:inline-flex; align-items:center; gap:8px; min-height:28px; padding:4px 8px; border:1px solid currentColor; border-radius:4px; font:600 12px/1.2 var(--font-data); letter-spacing:.04em` | outcome text always present; icon/shape may supplement |
| Data value | `font-family:var(--font-data); font-variant-numeric:tabular-nums; overflow-wrap:anywhere` | never animate through invented intermediate measurements |
| Focus | `outline:2px solid var(--action-primary); outline-offset:2px` | not clipped by container |
| Error/status region | inline text plus semantic icon/label, `aria-live="polite"` for async state | no shake, flashing or color-only error |
| Overlay | backdrop at z60; dialog at z70; popover z40 | one focus trap at a time; Escape closes topmost surface and returns focus |

### Brand and icons

- Use only the user-provided [Sentry symbol logo](https://github.com/dr4ken-soul/Sentry/blob/main/assets/sentry-logo.png) in the site header and footer. Do not render a text wordmark or the word “Sentry” as a logo anywhere in the interface. Use the supplied [favicon](https://github.com/dr4ken-soul/Sentry/blob/main/assets/sentry-favicon.png); do not invent, redraw, or alter either brand asset.
- The site uses the Clearance light palette (`--canvas: #F4F6F8`, `--surface: #FFFFFF`), so the black symbol logo is visible on the light backgrounds. Use the supplied logo as-is on a transparent background, without adding a colored box behind it. The supplied favicon is used as-is; if a background is needed for legibility at small sizes, use the site canvas color `#F4F6F8`.
- Use hand-authored inline SVG or Google Material Icons only if an icon is truly needed. No emoji, typed Unicode pictograms or new icon package. Provide accessible names for icon-only controls; hide decorative icons from assistive technology.

## 5. Screen-by-screen specification

### Landing — Gate Sequence with live decision branch

**Purpose:** explain Sentry quickly and let a first-time judge reach a genuine assessment. The page opens first; the workbench is not the root route.

**Reading order:** symbol-only logo/nav → hero heading/copy → primary and secondary CTA → interactive decision branch → evidence/provenance explanation → how the gate works → security/advisory boundary → closing CTA/footer.

**Hero copy:** use the exact approved heading and supporting text in §2. Primary `Try the demo`; secondary `Connect an agent`.

**Composition:**
- Desktop ≥1024px: two-column hero, `minmax(0, 1.1fr) minmax(360px, .9fr)`, 48px gap. Copy column left; actual interactive decision branch right.
- 768–1023px: one-column hero, copy then live branch.
- <768px: one-column, 24px section gaps, no horizontal overflow. Decision stages stack in the same reading order.
- Gate Sequence: intent → evidence → policy → verdict. The live branch must be backed by the actual check pathway. The default demo path uses clearly labeled synthetic `SAMPLE DATA` fixtures and the real deterministic evaluator; no canned verdict. The separate `LIVE CENTAUR` path is available only after access/terms are confirmed and must report unavailable status/fallback otherwise. Never mix sample and live evidence.
- Atmospheric image is a low-contrast landing-only background surface behind the content. Technical linework is an SVG overlay with labels/structure that do not look like source evidence. Provide a flat Clearance surface fallback.
- Explain what happens if live Centaur data is not available: show actual source status and configured policy fallback, not simulated success.

**Interactions:** `Try the demo` opens Check with a clearly labeled sample intent; CTA does not claim the check has already run. `Connect an agent` opens Integrate and requires account onboarding only when the user begins credential setup.

### Check — Decision Bench

**Purpose:** edit or submit an intent, select a policy, run an immediate assessment and understand the outcome.

- Desktop ≥1024px: workbench grid `minmax(300px, .8fr) minmax(0, 1.2fr)` with intent/policy controls left and decision trace right. The trace groups source evidence, policy checks and verdict as one connected record.
- 768–1023px: stacked controls then trace; details may become a disclosure panel.
- <768px: order is intent → run control → verdict → rule outcomes → evidence. Controls stay reachable without horizontal scrolling.
- The action is `Run check`; activation immediately begins evaluation and never submits or executes an order.
- Preserve the entered intent and policy selection if request fails or is retried. Disable duplicate submission while the same request is pending; allow a new run after completion.
- Completed result displays ALLOW/HOLD/BLOCK, each check outcome, source references/attribution when permitted, evidence timestamps and age, fallback applied, and optional AI explanation in a clearly separate section.
- AI failure leaves deterministic verdict, checks and evidence visible, with explanation state “Explanation unavailable”.
- Gate Trace only after completed result: illuminate intent → evidence → policy → verdict once; result text appears immediately and is never delayed by motion.

### Runs — Run Ledger

- Browsable, searchable and filterable assessment history; selected run opens its verdict and evidence detail.
- Anonymous users see only current-session results and a clear explanation that history is temporary. Saving requires account onboarding.
- Account history persists server-side until user deletes it. Each record exposes deletion and confirmation; deletion updates list and selected state, with server confirmation and recoverable error state.
- Desktop ≥1024px: list/detail split, 360px min list column, detail flexible. Mobile: list route → detail route; Back restores filters and scroll position.
- No invented volume, win rate, savings, performance or account statistics.

### Policies — guided creation then Rule Sheet

- First saved policy opens a short guided builder. It has no prefilled/invented rule set; user explicitly chooses or configures each supported rule.
- The approved configured settings include maximum Centaur evidence age and action when required evidence is missing or too old.
- After creation, edits use ordered Rule Sheet rows; selected rule’s explanation and controls appear in context.
- Save state is explicit. Preserve edits on request failure. Do not silently apply unsaved policy edits to a check.
- Account onboarding is required to save; anonymous users may inspect the policy concept without persistence.
- Policy deletion/edit behavior requires confirmation only when destructive or when it changes referenced history; exact behavior is a technical/product open item.

### Sources — Evidence Ledger

- Focused Centaur-backed evidence used by checks, not a clone of the full Centaur feed; separately show Sentry pair-registry provenance as configuration data, not trade evidence.
- Show Centaur source content only when permitted, sanitized, attributed and paired with the original source link. If unavailable/removed/access denied, say so; do not show stale cached source text as if current.
- For a pair decision, show the Sentry registry version and review status. Where provider-derived candidate data is shown in a review/source view, attribute and link CoinGecko as required and label it as a candidate source, not proof of venue availability or trade safety.
- Use a source list and selected detail on desktop; list → source detail with Back on mobile. Preserve originating run link.
- Distinguish Centaur events, messages, positions and trade views; do not collapse different IDs or assume the same timestamp semantics. Follow cursor pagination and expose freshness.

### Integrate — Protocol Bench

- Ordered steps: explain advisory boundary → account onboarding → create named agent → issue credential once → show copyable example request/response → non-executing test → manage/revoke credential.
- External agent calls require authentication. Public documentation does not expose private run/policy data or secrets.
- Credential is shown only at creation, with copy action and warning to store securely; revoke requires confirmation and immediately invalidates calls according to server behavior.
- Request example must be generated from the real API schema or unmistakably marked illustrative until schema is finalized. Non-executing test must not place trades or touch custody.
- The calling agent remains responsible for action; Sentry returns an advisory result only.

### Footer

Quiet reference footer with only the symbol logo, links to all five destinations, privacy/terms when published, and closing `Try the demo` CTA. No wordmark, social proof, newsletter, fabricated logo, or unapproved claims.

## 6. Data and result presentation rules

### Assessment response shown by the UI

Authoritative semantic result contract:

- `verdict`: `ALLOW | HOLD | BLOCK`.
- `checks`: ordered result for each configured check, including its outcome and concise reason.
- `pairRegistry`: Sentry registry version and review timestamp used by the pair allowlist check; distinguish sample fixture from the approved registry.
- `evidence`: permitted Centaur source references, attribution/original link, source timestamp and retrieval/freshness metadata when available. CoinGecko pair-candidate provenance is shown separately and is not Centaur trade evidence.
- `freshness`: age/state and whether policy fallback was applied.
- `explanation`: optional; AI-generated only when configured and clearly distinguished from deterministic check reasons.

Stable rule identifiers, units, evaluation order and result serialization are specified in `APP_BLUEPRINT.md` §5.2. Verify arithmetic and schema behavior in implementation; do not silently reinterpret the approved semantics. No missing field should be interpreted as `0`, `ALLOW` or “no evidence required.”

### Truth and provenance

- Separate `SAMPLE INPUT`, `PAPER MODE`, `LIVE CENTAUR`, `REPLAY` and `UNAVAILABLE` labels where relevant. Never imply sample input equals a real trade or that sample response data is live.
- Synthetic source records may exist only in the explicit `SAMPLE DATA` demo fixture path. The live path must never use fixtures. Do not invent real trader names/metrics, testimonials, assets, policy defaults or performance claims.
- Centaur HTML/source content is untrusted; sanitize before rendering.
- Pagination must complete before claiming a result is complete. Surface partial/incomplete response status.
- Centaur feed is seven-day bounded; `since` polling does not report removals. Do not derive durable completeness from a single `since` poll.
- Missing performance/valuation values are unknown, not zero. Generated summaries are not evidence for counts/rankings/consensus.

## 7. Interaction and state contracts

| Element | Trigger | State/result | Feedback | Recovery / alternate |
|---|---|---|---|---|
| Try the demo | click/Enter | open Check with sample intent | sample label shown | browser Back returns to landing |
| Run check | click/Enter | immediate server-side assessment; no order execution | pending label; preserve input | retry uses same input; prevent stale response replacing newer run |
| Policy fallback editor | change selection/value | unsaved policy draft | visibly mark unsaved | cancel restores saved value; save error preserves edits |
| Evidence reference | click/Enter | opens original source or in-app evidence view | attribution, freshness, external indicator | unavailable if removed/denied; no local source-text fallback |
| Save run/policy | click | account onboarding if anonymous, then server persistence | explain why account is needed | resume intended action after successful onboarding; discard safely if canceled |
| Connect agent | click | account onboarding then credential setup | step status; one-time credential reveal | revoke path; failed request preserves safe setup state |
| Delete saved item | click, confirm | server deletion | confirmation, then list updates | failure retains item and explains retry |
| Gate Trace | completed assessment only | one pass through four stages | verdict already visible | reduced motion: static linked highlight; interruption never blocks interaction |

### State inventory

| Flow | Initial | Pending | Success | Partial / empty | Error / offline / recovery |
|---|---|---|---|---|---|
| Auth | anonymous | Google OAuth/account setup | authenticated | user cancels | provider error; return to safe destination; no credential leakage |
| Check | no run | request pending, inputs preserved | deterministic result | required data incomplete or policy fallback applied | stale/missing/rate-limited/unavailable/network; distinct status, retry/cancel rules |
| AI explanation | not requested/disabled | explaining | cited explanatory text | not applicable | unavailable explanation; verdict and evidence remain |
| Runs | session-only or saved list | loading/deleting | list/detail | genuinely no saved runs | auth/network error; maintain filters and retry |
| Policies | no policy or selected policy | save pending | saved policy | no configured rules is a setup state, not implicit defaults | validation/save error, retain form |
| Sources | not selected | source fetch | attributed source | source absent/removed | show unavailable/denied/rate limit explicitly |
| Integration | not connected | setup/test request | authenticated test result | no credential | error/revoke state; no live trade action |

### Motion specification

- Shared easing: `cubic-bezier(.16, 1, .3, 1)` for entrance/feedback. Shared short transition: 120ms. Base state transition: 160ms. No motion blocks input.
- Check submission: visible text changes immediately to `Checking`; no fake percentage/progress bar.
- Result arrival: result and evidence update together. Optional arrival confirmation is opacity 0→1 with y-offset 4px→0 over 160ms; avoid conflicting with the Gate Trace timing.
- Verdict/rule status: word updates immediately; optional border/color transition 120ms. Never flash/pulse.
- Route content: opacity transition 120ms; focus moves to new route heading after navigation.
- Menus: opacity + y 4px over 120ms. Dialog/sheet: opacity + y 8px over 160ms. Reverse on close. Topmost overlay owns focus; Escape closes and restores focus.
- Gate Trace: after result is fully available, line/highlight runs in order intent → evidence → policy → verdict once. Do not imply progress while waiting for API. Reduced-motion preference: no positional animation; show a static connected highlight.
- Loading status, focus, outcome and data remain understandable without motion. Clean up timers/observers on route changes/unmount; respect document visibility for nonessential motion.

## 8. Responsive behavior

| Viewport | Layout |
|---|---|
| <480px | 16px page gutters; one-column; mobile Gate Rail strip; live path stacks; Check order intent → result → rules → evidence; no horizontal overflow except code/request block with internal scrolling and visible affordance. |
| 480–767px | One-column; 20px gutters; preserve same reading order; evidence detail is a route/sheet, never hover-only. |
| 768–1023px | Content max width; hero/Check stack unless measured space allows two columns without clipping; nav remains usable. |
| ≥1024px | 24–32px gutters; landing two-column hero; Check workbench split; Runs/Sources list-detail; Gate Rail persistent. |
| Height ≤640px | Avoid fixed-height hero/overlays; dialogs scroll internally; all primary actions remain visible or reachable. |
| 200% zoom/large text | Reflow to one column; long labels wrap; no clipped rule detail, evidence status or focus outline. |

Use the supplied `assets/hero-image.jpg` at its existing 16:9 framing without altering or recropping the source asset. Responsive CSS may scale it proportionally as a landing background; avoid distortion and keep content legible. SVG linework scales independently and must not obscure copy or source evidence.

## 9. Accessibility and safety UX

- Semantic landmarks, one `h1` per route, descriptive headings, visible keyboard focus and logical DOM/focus order.
- Every action available by keyboard; nav items are real links, controls are buttons; no hover-only evidence.
- ALLOW/HOLD/BLOCK uses text plus shape/position cue, not color alone. Data visualizations require text equivalents.
- Async state uses concise polite announcements. Avoid announcing every pagination row or repeated data point.
- WCAG 2.2 AA is the implementation target; contrast must be measured, not assumed. No compliance claim until tested.
- Support browser zoom/text scaling and reduced-motion preference. Gate Trace has a static equivalent.
- Error copy explains what failed and safe next action. Do not map permission failure to empty data.
- Explain that Sentry provides an advisory review, not investment advice, safety guarantee, execution or custody.
- Protect secrets, avoid logging credentials or full sensitive intents unnecessarily, and explain account requirement at the moment persistence/agent connection is chosen.

## 10. Asset and tool plan

| Asset/tool | Role | Status and requirements |
|---|---|---|
| User-supplied image `assets/hero-image.jpg` | Landing-only atmosphere | Available at [`assets/hero-image.jpg`](https://github.com/dr4ken-soul/Sentry/blob/main/assets/hero-image.jpg) in the [Sentry GitHub repository](https://github.com/dr4ken-soul/Sentry). User identifies it as the selected Unsplash white-fabric image, already reframed to 16:9. Use as-is; no further crop/reframe/restyle/recolor. Responsive loading and flat fallback needed. |
| Technical linework | Decorative SVG overlay | Coded, accessible decorative layer; hide from assistive tech when redundant; must not mimic live evidence. |
| Interactive Gate Sequence | Foreground product proof | Real workbench and deterministic evaluator; synthetic fixtures only in clearly labeled `SAMPLE DATA` path; never use fixtures as live evidence or a canned verdict. |
| Sentry symbol logo and favicon | Brand | Use [`assets/sentry-logo.png`](https://github.com/dr4ken-soul/Sentry/blob/main/assets/sentry-logo.png) and [`assets/sentry-favicon.png`](https://github.com/dr4ken-soul/Sentry/blob/main/assets/sentry-favicon.png) as supplied. Logo symbol only, no wordmark anywhere. On the Clearance light site background (`#F4F6F8` canvas and `#FFFFFF` surface), the black logo is legible; keep its background transparent and do not add a box. Use the favicon as supplied; if a tile is needed, use `#F4F6F8`. |
| React Router/Cloudflare Vite/Workers/D1 | Runtime/build/hosting | Gate 8 approved. Verify exact compatible current releases before any install. |
| Better Auth + Google OAuth | Authentication | Approved direction; exact D1 setup, current releases/security, redirect and session config to verify. |
| Gemini | Optional external service | Not required for verdict. Server-side and separately configured; use an appropriate paid-service handling tier if approved. No Centaur data for prohibited training/evaluation uses. |
| Centaur API | External data | Live integration only after production eligibility, terms, scopes and source retention are confirmed. Server-side only. |
| Additional UI libraries/MCPs/analytics | Not selected | No specific need; do not install/connect by default. |

## 11. Acceptance criteria

- A first-time judge can open the landing page, start a sample assessment without account creation and identify sample mode.
- Running a check evaluates immediately and never places or submits an order to a venue.
- Result displays ALLOW/HOLD/BLOCK, check-by-check outcome, permitted evidence references and freshness/fallback.
- A configured stale/missing-data policy is shown in the result; no absent numeric value is coerced to zero.
- When AI is unavailable, deterministic result and evidence remain usable.
- Sample/replay/live/unavailable states are unmistakably labeled; no fake data presented as live.
- Account is requested only when saving policies/runs or connecting an agent. Saved history/policies persist until user deletion.
- Integration flow issues/revokes per-agent credentials, provides a real-schema request example, and a test that does not execute trades.
- Five destinations are discoverable through Gate Rail at desktop and mobile; normal browser back/refresh/direct links work.
- Policies use guided creation followed by Rule Sheet editing and contain no invented default rules.
- Sources are attributed and linked when allowed, sanitized, fetched on demand, and shown unavailable when missing.
- Gate Trace occurs once after result, never delays the verdict, and has a static reduced-motion state.
- Responsive layouts work at 360px, tablet, desktop and 200% zoom without horizontal page overflow.
- No unsupported metrics, testimonials, logos, screenshots or claims appear.
- Exact production Centaur and AI data flows are not enabled until required permissions/terms are confirmed. The Centaur condition is satisfied as of 2026-12-15 and live evidence is enabled; the optional AI data flow stays off until its own approval and configuration.

## 12. Remaining decisions and external gates

### 12a. Implemented UI behaviour (verified in the shipped build)

- **Runs — anonymous session ledger.** Every completed assessment on `/check` is appended to a session-only ledger in `sessionStorage` (`app/lib/session-runs.ts`, capped at 50 entries). `/runs` lists those anonymous runs alongside account-scoped saved runs, marks the anonymous count explicitly, and deletes an anonymous run from session storage without a server call. Nothing anonymous is written to `localStorage`, a cookie, or the server, and the ledger disappears when the browser session ends. The account list remains owner-scoped and persists until deletion.
- **Policies — complete guided creation and editing.** Every enabled rule collects its own value: pairs, sides, order types, maximum base quantity, maximum limit notional, evidence-required, and maximum evidence age. The Rule Sheet lists every rule with its configured values so an operator can see what is actually in force. An existing policy can be loaded into the form and saved as a new version through `PUT /api/policies/:id`; the server increments the policy version. Validation errors from the server are shown without discarding the entered values, and the submit control is disabled while a save is in flight.
- **Integrate — executable non-executing test.** The test posts a real inert intent to `POST /api/v1/evaluate` with `mode=agent`, the issued credential, and a selected owned policy. It reports the returned verdict and the per-check outcomes, and it explains what is missing when it cannot run (no credential, or no policy yet, with a link to `/policies`). It never submits, routes, or executes an order.
- **Auth — Google sign-in routing.** Better Auth is mounted at `basePath=/auth`, matching the `auth/*` route the application registers. The sign-in link, the OAuth callback, and the session endpoints all resolve under `/auth/*`.

### 12b. External gates (credentials, permissions, operator actions)

- Google OAuth requires `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` plus a registered OAuth client whose authorized redirect URI is `<origin>/auth/callback/google`. The application side is complete and the provider is enabled automatically once both values are present. Live evidence is gated on one shared server configuration check, and additionally requires the maintained Sentry-approved pair registry (`SENTRY_PAIR_REGISTRY_VERSION`, `SENTRY_PAIR_REGISTRY_REVIEWED_AT`, `SENTRY_PAIR_REGISTRY_REVIEW_STATUS=approved`); a live result must never report the sample pair-registry fixture. The explanation is an independent request that never returns a verdict, and "Save run" persists the exact reviewed result through a server-owned pending run id. Live evidence is gated on one shared server configuration check: the Centaur credential, live enablement, the operator's access-and-terms confirmation, and the operator's legal identity. When any of those is absent the live branch shows the truthful unavailable/fallback state and names what is missing; it never shows a fabricated live verdict and never substitutes sample evidence. The consent screen must also be **published to "In production"**: while it is in Testing, only accounts on the test-user allowlist can sign in. Once published, any Google account can sign up normally, because Sentry requests only the basic identity scopes `openid`, `email` and `profile`.
- Live Centaur mode requires `CENTAUR_API_KEY` and `CENTAUR_LIVE_ENABLED=true`, plus Centaur's written permission and an agreed Order Form. The full v2 contract is implemented in `app/lib/centaur-client.ts`.
- The CoinGecko importer requires `COINGECKO_API_KEY`, `COINGECKO_IMPORTER_ENABLED=true`, and `COINGECKO_TERMS_ACCEPTED=true` recording acceptance of CoinGecko's commercial terms. A paid plan and visible CoinGecko attribution are required for customer-facing use.
- Durable persistence requires `DATABASE_URL` for the managed Postgres database (pooled) and optionally `DATABASE_URL_UNPOOLED` for migrations. The schema is applied automatically and idempotently on boot.
- The privacy notice cannot be published until the operator supplies the legal name, address, privacy contact, processors, transfer locations, and effective date.
- A formal WCAG 2.2 AA audit across real browsers and devices has not been performed; the automated and code-level checks in this repository are not a substitute for it.



Completed profile decisions recorded on 2026-12-11:
- Policy catalog: configurable allowed crypto-spot pairs; allowed side/order type; maximum base quantity (plus quote-notional cap only for limit orders when directly calculable); required Centaur evidence presence/freshness with per-policy fallback. No rule is silently pre-enabled.
- FIX profile: FIX Latest `NewOrderSingle` in FIX JSON v1; crypto spot; Market (OrdType `1`) and Limit (`2`); Buy (Side `1`) and Sell (`2`); require StandardHeader with `MsgType=D` plus `ClOrdID`, `Symbol`, `Side`, `TransactTime`, `OrderQty`, `OrdType`; require `Price` only for Limit; require TimeInForce Day (`0`), GTC (`1`), IOC (`3`), or FOK (`4`); no GTD/expiry fields; reject unsupported order fields. Treat message as inert assessment input only; no venue-compatibility claim.
- Symbol handling: canonical `BASE/QUOTE`; trim surrounding whitespace, uppercase asset codes, require exactly one slash, keep USD/USDT/USDC distinct, no automatic aliases (e.g. XBT→BTC), and reject pairs absent from the maintained Sentry-approved registry.
- V1 account model: individual Google-authenticated accounts only; self-service signup for any Google account with verified email; no teams/workspaces or role system.
- Account session: seven-day session window refreshed while active; secure HTTP-only cookie; logout invalidates the server session.
- Public demo supports both a synthetic-fixture mode labeled `SAMPLE DATA` (real deterministic evaluator, not canned verdicts) and a separate live Centaur mode enabled only after access/terms confirmation. While live access is unavailable, show true unavailable state/fallback.
- Configurable rule values are entered by the policy owner; no rules are pre-enabled and no numeric risk thresholds are preset.
- Missing/stale evidence fallback options are `ALLOW`, `HOLD`, `BLOCK`; new policies default to `HOLD`.
- Verdict aggregation approved (2026-12-11): any failed pair/side/order-type/size rule or `BLOCK` evidence fallback → `BLOCK`; otherwise any unresolved required check or `HOLD` fallback → `HOLD`; otherwise `ALLOW` only if every enabled rule passes or an evidence fallback is explicitly `ALLOW`. Invalid FIX requests are schema-validation errors, not verdicts.
- Working product disclosure approved, pending legal review: “Sentry provides informational, advisory assessments only; it is not investment advice, does not guarantee safety or outcomes, and never places orders. The calling agent/operator independently decides whether to act.”
- Saved user records: delete active-store records and linked records immediately after confirmed deletion; encrypted backups expire within 30 days. Verify Cloudflare backup behavior and legal constraints before implementation/launch.
- Hero image is available at `assets/hero-image.jpg` in the Sentry repository and must be used as-is. The supplied logo is [`assets/sentry-logo.png`](https://github.com/dr4ken-soul/Sentry/blob/main/assets/sentry-logo.png), and the supplied favicon is [`assets/sentry-favicon.png`](https://github.com/dr4ken-soul/Sentry/blob/main/assets/sentry-favicon.png). Use the symbol only, with no wordmark or fabricated brand assets.

Settled recommendations and remaining external gates:
1. **Pair-registry operating choice:** the selected production candidate provider is CoinGecko Basic, not CoinGecko Demo: $35/month monthly or $29/month billed annually, 100,000 monthly calls, 300 requests/minute, with mandatory attribution. Use its paginated CEX tickers for discovery only; never auto-approve pairs or use vendor prices for verdicts. Confirm in writing that a persistent Sentry-curated normalized pair registry fits the Basic license; if not, use CoinGecko's custom Enterprise agreement. For the hackathon's isolated `SAMPLE DATA` path, use a static synthetic pair fixture and no external requests. Full API call shape, alternatives and the review/import process are in `APP_BLUEPRINT.md` §5.2.
2. **Rule IDs, units and ordering are settled** in `APP_BLUEPRINT.md` §5.2. Values remain user-entered per policy; no rule is pre-enabled and no numeric threshold is preset.
3. **Build both Centaur paths now; gate only real-data activation.** Implement the isolated synthetic `SAMPLE DATA` mode and the server-side `LIVE CENTAUR` adapter, mode selection, configuration, UI states and contract/mocked tests in parallel. Keep actual Centaur requests and live activation disabled until partner access and applicable data-use/display terms are confirmed; meanwhile show the honest unavailable state and configured fallback. Never pass fixtures through the live path or label them as live. Self-service key creation alone does not establish Sentry's organizational access, display rights, scope or fees. No public documentation establishes Sentry-specific eligibility or approval turnaround; do not wait on an assumed timeline. Ask Centaur in parallel for written confirmation of eligibility, scope, public display/derived-data rights, attribution, retention/deletion/suppression, fees/Order Form and key/access timing.
4. **Privacy and advisory wording:** the expanded working disclosure and Sentry-specific privacy-notice approach are recorded in `APP_BLUEPRINT.md` §7. Final counsel review and factual operator/vendor/contact/transfer details are production publication gates; do not invent or leave placeholders in a published notice.
5. Gemini remains optional for a later release only and is off unless separately approved, including plan and data handling.

These decisions alone do not authorize implementation, external service connections or deployment. Once implementation is authorized, build both the sample path and the Centaur adapter now; keep only real Centaur requests/live activation disabled until partner access and applicable terms are confirmed. Optional AI integration remains off unless separately approved.

## 13. Research and evidence record

- Centaur docs checked 2026-12-11: [Build with the API quickstart](https://docs.centaur.io/integrations/api-quickstart) explicitly documents a no-account fictional sample feed and a key-required live mode; [Get access](https://docs.centaur.io/guides/overview/authentication) says an active, email-verified account can create a REST API key; [Partner API Terms](https://docs.centaur.io/legal/partner-api-terms-of-service) (updated 2026-08-13) frame the Partner Platform for organisational/business use and condition Derived Data/Source Content display licences on the applicable Order Form and fees. User reports no confirmed Sentry access/licence. Build the live adapter against documented contracts/mocks now, but keep real-data requests and production activation blocked pending written confirmation; public documentation did not establish Sentry eligibility or approval turnaround.
- Pair-source comparison checked 2026-12-11: CoinGecko ticker/coin-ID endpoints, [pricing](https://www.coingecko.com/en/api/pricing) and [API terms](https://www.coingecko.com/en/api_terms); CoinMarketCap exchange-pair endpoint/pricing/commercial terms; CoinPaprika markets/pricing/Enterprise; CCData API license; DEX Screener API terms; and selected official venue catalogues/terms. Decision: CoinGecko Basic is selected for CEX pair-candidate discovery, subject to written confirmation of persistent curated-registry use; rejected options and endpoint/cost/license comparison are in `APP_BLUEPRINT.md` §5.2.
- Cloudflare Workers React Router guide, Worker secrets, Turnstile and pricing/limits were researched. Reverify current limits and exact plugin versions before build.
- Google web-server OAuth and policy pages were researched; exact registered redirect URI required; client secrets remain server-side.
- Better Auth, React Router and Cloudflare SDK security/release searches were performed as discovery only. No complete package/repository audit or install occurred; choose patched supported versions after current official checks.
- External research recorded here is targeted to Sentry's planned integrations, not an exhaustive audit of every available vendor, package, or data source. Recheck current primary documentation and terms before implementation.