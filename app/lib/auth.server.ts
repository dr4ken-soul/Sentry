import { betterAuth } from "better-auth";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { resolveAuthSecret } from "./auth-secret";
import { ensureAuthSchema } from "./auth-schema.server";
export { resolveAuthSecret } from "./auth-secret";

export function resolveAuthDatabasePath(env: Record<string, string | undefined> = process.env): string {
  if (env.AUTH_DATABASE_PATH) return env.AUTH_DATABASE_PATH;
  return env.NODE_ENV === "production" ? "/tmp/sentry/sentry.sqlite" : ".data/sentry.sqlite";
}

const databasePath = resolveAuthDatabasePath();
mkdirSync(dirname(databasePath), { recursive: true });
const database = new DatabaseSync(databasePath);
database.exec("PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;");
ensureAuthSchema(database);

const google = process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET ? {
  clientId: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  prompt: "select_account" as const,
} : undefined;

export const auth = betterAuth({
  appName: "Sentry",
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
  secret: resolveAuthSecret(),
  database,
  ...(google ? { socialProviders: { google } } : {}),
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
    cookieCache: { enabled: false },
  },
  advanced: {
    cookiePrefix: "sentry",
    useSecureCookies: process.env.NODE_ENV === "production",
  },
  trustedOrigins: (process.env.BETTER_AUTH_TRUSTED_ORIGINS || process.env.BETTER_AUTH_URL || "http://localhost:3000").split(",").map(x => x.trim()),
});

export type AuthSession = typeof auth.$Infer.Session;

export async function getSession(request: Request): Promise<AuthSession | null> {
  return auth.api.getSession({ headers: request.headers });
}

export async function requireSession(request: Request): Promise<AuthSession> {
  const session = await getSession(request);
  if (!session) throw new Response("Authentication required", { status: 401 });
  return session;
}
