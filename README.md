# Sentry

Source-backed advisory review gate for proposed crypto-spot trade intents. Sentry returns `ALLOW`, `HOLD`, or `BLOCK`; it never places orders or holds funds.

## Local commands

```sh
cp .env.example .env
npm install
npm run dev
npm test
npm run typecheck
npm run build
```

The public Check runs a deterministic evaluator over explicitly labeled `SAMPLE DATA`. `LIVE CENTAUR` remains unavailable until partner access and data-display permission are confirmed. Agent credentials are shown once and only hashes are persisted.

## Deployment architecture

The production server build uses React Router framework mode and the official `@vercel/react-router` preset. The Better Auth schema in `migrations/0000_better_auth.sql` and Sentry tables in `migrations/0001_sentry.sql` preserve Cloudflare D1 compatibility. Local/Vercel development uses a Better Auth SQLite fallback; production Cloudflare deployment can bind D1 through the same repository boundary. Required secrets are listed in `.env.example` and must never be committed.

## External blockers

Google OAuth, Better Auth persistence, Centaur live access/display rights, CoinGecko Basic license confirmation, production D1 binding, and operator legal/privacy facts require user-provided credentials and approvals.
