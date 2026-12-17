# Sentry

Final project status and known limitations: [`FINAL_STATUS.md`](./FINAL_STATUS.md).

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

The public Check runs a deterministic evaluator over explicitly labeled `SAMPLE DATA`. A strictly separate `LIVE CENTAUR` branch is available on the server and is enabled when the partner credential, live enablement and the access/licence/terms confirmation are all present. The two modes never mix, and a live result is never labelled as sample or the other way round. Agent credentials are shown once and only hashes are persisted.

## Deployment architecture

The production server build uses React Router framework mode and the official `@vercel/react-router` preset, deployed on Vercel. Durable storage is Supabase Postgres: `DATABASE_URL` is the transaction pooler (port `6543`) used at runtime and `DATABASE_URL_UNPOOLED` is the session-mode URL (port `5432`) used for schema changes. The deployed application applies its own idempotent schema at boot, so no manual migration command is required. The Better Auth schema in `migrations/0000_better_auth.sql` and the Sentry tables in `migrations/0001_sentry.sql` also preserve Cloudflare D1 compatibility, and a D1 binding can still be used through the same repository boundary. Required secrets are listed in `.env.example` and must never be committed.

## Current status

| Area | State |
|---|---|
| Durable persistence (Supabase Postgres) | **Connected** — schema applied at boot; `database: true` in `/api/health` |
| Centaur live evidence | **Enabled** — every documented scope reaches 200, including the partner-only `webhooks.manage` |
| Account authentication | **Enabled through Privy** — Google and email sign-in are configured in production; direct Better Auth Google OAuth remains an optional fallback. The navigation shows a server-confirmed `Account connected` state and exposes sign-out only after authentication |
| CoinGecko pair candidates | **Demo key verified; importer gated** — `COINGECKO_API_KEY` works against CoinGecko Demo (`200`), not Pro. `COINGECKO_PRO=false`; `COINGECKO_APPROVED_EXCHANGES=binance,coinbase,kraken` is configured. Commercial activation additionally requires `COINGECKO_TERMS_ACCEPTED=true` and `COINGECKO_IMPORTER_ENABLED=true` |
| Privacy notice and terms | **Published** — operator identity, contact, processors, transfer locations, effective date and governing law are configured; `/privacy` and `/terms` are live |
| Optional AI explanation | **Off** — enabled only when `AI_PROVIDER`/`AI_API_KEY` are set; it never affects the deterministic verdict |

Production authentication uses Privy for Google and email; the server verifies the Privy access token before issuing Sentry's signed session cookie. The core sample and live Centaur workflows are deployed. Remaining items are documented in `FINAL_STATUS.md` and the audit files, including optional provider activation and external compliance work.
