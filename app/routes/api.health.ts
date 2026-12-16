import type { Route } from "./+types/api.health";
import { resolveDatabaseConfig } from "~/lib/database-url";
import { resolveCentaurAccess } from "~/lib/centaur-access";
import { resolveApprovedPairRegistry } from "~/lib/approved-pair-registry";
import { ensureDatabaseSchema, getBootstrapState } from "~/lib/schema-bootstrap.server";

export async function loader(_: Route.LoaderArgs) {
  // Vercel may serve this route from its own serverless function, so the
  // bootstrap is driven here as well. It is memoised and idempotent.
  await ensureDatabaseSchema();
  const config = resolveDatabaseConfig(process.env);
  const liveAccess = resolveCentaurAccess(process.env);
  const registry = resolveApprovedPairRegistry();
  return Response.json({
    status: "ok",
    configured: {
      betterAuth: Boolean(process.env.BETTER_AUTH_SECRET),
      privy: Boolean(process.env.PRIVY_APP_ID && process.env.PRIVY_APP_SECRET),
      googleDirect: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
      centaur: Boolean(process.env.CENTAUR_API_KEY),
      coingecko: Boolean(process.env.COINGECKO_API_KEY),
      // The durable database is the one the app actually uses. `DB` is the
      // Cloudflare D1 binding and is not set on Vercel.
      database: config.mode === "postgres" || Boolean(process.env.DB),
      databaseProvider: config.provider,
      databaseSchema: getBootstrapState(),
    },
    live: {
      enabled: process.env.CENTAUR_LIVE_ENABLED === "true",
      access: liveAccess.allowed,
      missing: liveAccess.missing,
      approvedRegistry: registry ? registry.version : null,
      approvedRegistryReviewedAt: registry?.reviewedAt ?? null,
    },
  });
}
