import { betterAuth } from "better-auth";
import { kyselyAdapter } from "@better-auth/kysely-adapter";
import { Kysely, PostgresDialect } from "kysely";
import pg from "pg";
import { resolveAuthSecret } from "./auth-secret";
import { AUTH_BASE_PATH } from "./auth-base";
import { resolveDatabaseConfig, resolvePostgresPoolOptions } from "./database-url";

/**
 * Durable Better Auth storage backed by Postgres.
 *
 * Used when `DATABASE_URL` is configured. The pooled connection string is the
 * right choice for serverless; `DATABASE_URL_UNPOOLED` is used for schema
 * checks and migrations.
 */
export function createPostgresAuth(connectionString: string) {
  const options = resolvePostgresPoolOptions(connectionString);
  const pool = new pg.Pool({
    connectionString,
    max: options.max,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
    ...(options.ssl ? { ssl: options.ssl } : {}),
    // PgBouncer in transaction mode cannot keep a server-side prepared statement open.
    ...(options.poolMode === "transaction" ? { options: "-c statement_cache_mode=never" } : {}),
  } as never);
  const db = new Kysely<any>({ dialect: new PostgresDialect({ pool }) });

  const google = process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET ? {
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    prompt: "select_account" as const,
  } : undefined;

  return betterAuth({
    appName: "Sentry",
    baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
    basePath: AUTH_BASE_PATH,
    secret: resolveAuthSecret(),
    database: kyselyAdapter(db),
    ...(google ? { socialProviders: { google } } : {}),
    session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24, cookieCache: { enabled: false } },
    advanced: { cookiePrefix: "sentry", useSecureCookies: process.env.NODE_ENV === "production" },
    trustedOrigins: (process.env.BETTER_AUTH_TRUSTED_ORIGINS || process.env.BETTER_AUTH_URL || "http://localhost:3000").split(",").map(x => x.trim()),
  });
}

/** Chooses the durable auth backend when Postgres is configured, otherwise SQLite. */
export function shouldUsePostgresAuth(env: Record<string, string | undefined> = process.env): boolean {
  return resolveDatabaseConfig(env).mode === "postgres";
}