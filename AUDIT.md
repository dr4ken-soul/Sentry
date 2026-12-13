# Implementation audit

Status: **PARTIAL — deployed public demo verified; account persistence and live integrations remain credential/permission blocked**.

## Implemented and verified

- All four authoritative specifications were read before implementation and remain unchanged.
- Deterministic FIX JSON v1 crypto-spot evaluator covers the seven stable rule IDs in the required order, exact-decimal quantity/notional comparisons, freshness boundaries, and ALLOW/HOLD/BLOCK aggregation.
- Public SAMPLE DATA and LIVE CENTAUR paths are isolated. Real Centaur requests remain permission-gated and truthfully unavailable.
- Better Auth with Google OAuth configuration, secure seven-day sessions, SQLite local fallback, Cloudflare D1 repository boundary/migration, and owner-scoped account APIs are implemented.
- Forged owner headers and invalid agent bearer credentials are rejected by integration tests.
- Agent credentials are generated server-side, revealed once, stored only as hashes, and revocable.
- Landing, Check, Runs, Policies, Sources, Integrate, privacy and terms routes render successfully.
- Landing includes the supplied hero image and logo, technical SVG linework, and a server-backed interactive sample assessment.
- Check includes separate sample/live states, editable FIX fields, preserved input, and a reduced-motion-safe Gate Trace.
- Clearance tokens, responsive Gate Rail, pointer/hover/focus states, semantic verdict states, and reduced-motion rules are implemented.
- `.env` and secret patterns are ignored; `.env.example` is tracked. No credential values were invented.

## Verification

- `npm install`: passed; npm reports 3 moderate dependency advisories for review.
- `npm test`: PASS — 13 files, 30 tests.
- `npm run typecheck`: PASS.
- `npm run build`: PASS.
- Local production server smoke test: all six primary UI routes and `/api/health` returned HTTP 200.
- Security smoke test: forged owner headers and invalid agent bearer credentials returned HTTP 401.

## External gates

- Google OAuth requires `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
- Cloudflare D1 requires `DB`, `D1_DATABASE_ID`, and migration execution.
- Centaur live mode requires an approved key, written permission/terms, and `CENTAUR_LIVE_ENABLED=true`.
- CoinGecko importer requires written registry-use approval, a Pro key, and `COINGECKO_IMPORTER_ENABLED=true`.
- Production auth requires `BETTER_AUTH_SECRET`; agent credential issuance requires `AGENT_CREDENTIAL_PEPPER`. Vercel SQLite in `/tmp` is scratch-only and is not durable across function instances.
- Production privacy publication requires the operator legal name, address, and privacy contact.

## Production deployment correction (2026-12-13)

- FIXED: Vercel project framework changed from `Other` to `React Router`; the first deployment had built a static artifact and correctly produced 404s.
- FIXED: production auth storage now uses writable `/tmp/sentry/sentry.sqlite` instead of creating `.data/` on Vercel's read-only filesystem; a regression test covers path selection.
- FIXED: Deployment Protection was disabled for public access.
- PASS: production deployment `dpl_H3RENx2Fg4H4M6LeYjE9XB5UMQrV` is READY with the React Router SSR function and route functions.
- PASS: external fetches verified `/`, `/check`, `/runs`, `/policies`, `/sources`, `/integrate`, and `/api/health` return rendered Sentry content.
- BLOCKED: durable account/policy/run/agent persistence on Vercel requires a hosted database and acceptance of the marketplace provider terms; no durable account behavior is claimed.
- BLOCKED: Google OAuth requires the user's Google OAuth credentials and production callback registration.
