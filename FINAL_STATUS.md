# Sentry — final project archive

Finalized on 2026-12-17 UTC. This repository is retained as the complete GitHub archive of the Sentry hackathon project.

## Product

Sentry is a source-backed advisory review gate for proposed crypto-spot trade intents from AI trading agents. It validates an inert FIX Latest `NewOrderSingle` intent, evaluates explicit policy rules in deterministic order, attaches evidence/freshness provenance, and returns `ALLOW`, `HOLD`, or `BLOCK`.

Sentry does not place, route, or execute orders and does not hold funds or assets. The calling agent or operator independently decides whether to act.

## Final state

- Production runtime: Vercel React Router Node serverless
- Durable persistence: Supabase Postgres
- Authentication: Privy Google/email sign-in, with Better Auth as fallback
- Public assessment: clearly labelled `SAMPLE DATA`
- Live assessment: separate `LIVE CENTAUR` path behind credential, enablement, and access/terms gates
- Evidence: attributed source references, freshness, pair-registry provenance, and truthful partial/unavailable states
- Owner data: owner-scoped runs and policies; agent credentials shown once and stored as hashes
- Optional AI explanation: implemented but off unless separately configured; it cannot alter a deterministic verdict
- CoinGecko candidate discovery: implemented but commercially gated; the current Demo credential does not authorize commercial activation

## Authentication finalization

The final authentication flow:

1. Privy owns Google and email authentication.
2. The browser observes asynchronous Privy completion.
3. The server verifies the Privy access token and issues Sentry's signed HttpOnly session cookie.
4. `/api/auth/session` reports server-confirmed authentication without exposing owner IDs or email addresses.
5. The persistent navigation displays `Account connected` and `Sign out` only while authenticated.
6. Sign-out ends the provider session, revokes the active local session, clears the one-time exchange marker, and hides the sign-out control only after revocation succeeds.

The authentication-state fix was verified in commit `6e75d1935a6cad402eb3eb00c256833e55f9cc10`; later `main` commits record the restored Vercel project and the verified live-provider configuration.

## Verification at finalization

- 91 test files passed
- 347 tests passed
- Typecheck passed
- Lint passed
- Production build passed
- Production deployment reached `Ready`
- Live `/api/auth/session` returned the expected unauthenticated state for an anonymous request
- Live `/api/health` reports Supabase schema `ok`, Privy configured, Centaur live access enabled with no missing gates, and CoinGecko configured
- The live Evidence Ledger returned 1,904 attributed references and truthfully reported `partial` because bounded pagination reached its cap
- The client bundle contained the connected/sign-out UI and did not contain `PRIVY_APP_SECRET`

## Branches

- `main` — final application and documentation state
- `fix/privy-session-ui` — final authentication-state branch, fast-forwarded into `main`
- `demo-video` — demo-video production branch containing the valid 90-second MP4, Remotion source, proof stills, narration samples, score/SFX, capture provenance, documentation, licence records, and checksum

Final demo MP4:

https://raw.githubusercontent.com/dr4ken-soul/Sentry/demo-video/demo-video/out/sentry-demo.mp4

SHA-256:

`41c0c36e43fe02c32283ac5170558131612b265e72de9806208f2c7d07b3cd84`

## Known limitations retained honestly

- The shipped deadline MP4 is a 90-second 1920x1080 H.264/AAC still-sequence fallback; the complete animated 60fps Remotion source is preserved on `demo-video`, but that full animated master was not rendered.
- The pending-run save handoff still uses process-local storage rather than the available durable repository methods.
- Production Privy account deletion is not yet proven against the external Privy user lifecycle.
- The CoinGecko workflow does not yet implement the documented commercial scheduler, global registry maintenance, and credit alerting.
- Formal WCAG 2.2 AA, qualified legal review, provider-level backup/retention verification, and dependency-advisory remediation remain outstanding.
- Formal qualified legal review remains advisable for the published notices.

This archive preserves the work and its honest status. The local sandbox was removed after the final GitHub state was verified. The Vercel project was inadvertently deleted during cleanup and immediately recreated; the original `sentry-ten-gold.vercel.app` hostname, React Router preset, GitHub `main` connection and public deployment were restored. The operator subsequently restored the Supabase, Privy, Centaur and CoinGecko bindings. Production now verifies Supabase schema `ok`, Privy configured, Centaur live access enabled with no missing gates, CoinGecko configured, and a live Evidence Ledger returning attributed references with truthful partial pagination state.
