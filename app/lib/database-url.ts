export type DatabaseMode = "postgres" | "sqlite" | "memory";
export type DatabaseProvider = "supabase" | "postgres-generic" | "sqlite" | "memory";

export interface DatabaseConfig {
  mode: DatabaseMode;
  provider: DatabaseProvider;
  connectionString?: string;
  directConnectionString?: string;
  reason: string;
}

export interface PostgresPoolOptions {
  max: number;
  poolMode: "transaction" | "session";
  ssl?: { rejectUnauthorized: boolean };
  /** Set only when the driver must not rely on server-side prepared statements. */
  statementTimeout?: number;
}

/**
 * Detects a Supabase connection string.
 *
 * Supabase exposes two host shapes: the shared pooler
 * (`aws-<index>-<region>.pooler.supabase.com`) and the direct host
 * (`db.<project-ref>.supabase.co`).
 */
export function isSupabaseConnectionString(connectionString: string): boolean {
  try {
    const host = new URL(connectionString).hostname.toLowerCase();
    return host.endsWith(".pooler.supabase.com") || host.endsWith(".supabase.co");
  } catch {
    return false;
  }
}

/**
 * Connection options for the Postgres driver.
 *
 * Supabase's transaction pooler (port 6543) is a PgBouncer in transaction mode:
 * a server-side session cannot be held across requests, so the pool is capped
 * at one connection and prepared statements are not used. SSL is required for
 * every hosted database.
 */
export function resolvePostgresPoolOptions(connectionString: string): PostgresPoolOptions {
  const isTransactionPooler = connectionString.includes(":6543") || /pgbouncer=true/i.test(connectionString);
  const isLocal = /localhost|127\.0\.0\.1/.test(connectionString);

  const options: PostgresPoolOptions = {
    max: isTransactionPooler ? 1 : 5,
    poolMode: isTransactionPooler ? "transaction" : "session",
  };
  if (!isLocal) options.ssl = { rejectUnauthorized: false };
  return options;
}

/** Resolve the durable database configuration without opening a connection. */
export function resolveDatabaseConfig(env: Record<string, string | undefined>): DatabaseConfig {
  if (env.DATABASE_URL) {
    const provider: DatabaseProvider = isSupabaseConnectionString(env.DATABASE_URL) ? "supabase" : "postgres-generic";
    return {
      mode: "postgres",
      provider,
      connectionString: env.DATABASE_URL,
      directConnectionString: env.DATABASE_URL_UNPOOLED ?? env.DATABASE_URL,
      reason: `DATABASE_URL configured (${provider})`,
    };
  }
  if (env.AUTH_DATABASE_PATH) {
    return {
      mode: "sqlite",
      provider: "sqlite",
      connectionString: env.AUTH_DATABASE_PATH,
      reason: "AUTH_DATABASE_PATH configured without DATABASE_URL",
    };
  }
  return { mode: "memory", provider: "memory", reason: "no durable database configured" };
}

/** Return a log-safe connection summary; credentials are deliberately discarded. */
export function redactConnectionString(url: string): string {
  try {
    const parsed = new URL(url);
    const database = parsed.pathname.replace(/^\//, "");
    return `${parsed.protocol}//${parsed.hostname}${database ? `/${database}` : ""}`;
  } catch {
    return "invalid-connection-string";
  }
}

export function resolveAuthDatabaseTarget(env: Record<string, string | undefined>): { provider: "postgres" | "sqlite"; url?: string } {
  const config = resolveDatabaseConfig(env);
  if (config.mode === "postgres") return { provider: "postgres", url: config.connectionString };
  if (config.mode === "sqlite") return { provider: "sqlite", url: config.connectionString };
  return { provider: "sqlite" };
}