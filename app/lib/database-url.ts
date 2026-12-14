export type DatabaseMode = "postgres" | "sqlite" | "memory";

export interface DatabaseConfig {
  mode: DatabaseMode;
  connectionString?: string;
  directConnectionString?: string;
  reason: string;
}

/** Resolve the durable database configuration without opening a connection. */
export function resolveDatabaseConfig(env: Record<string, string | undefined>): DatabaseConfig {
  if (env.DATABASE_URL) {
    return {
      mode: "postgres",
      connectionString: env.DATABASE_URL,
      directConnectionString: env.DATABASE_URL_UNPOOLED ?? env.DATABASE_URL,
      reason: "DATABASE_URL configured",
    };
  }
  if (env.AUTH_DATABASE_PATH) {
    return {
      mode: "sqlite",
      connectionString: env.AUTH_DATABASE_PATH,
      reason: "AUTH_DATABASE_PATH configured without DATABASE_URL",
    };
  }
  return { mode: "memory", reason: "no durable database configured" };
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
