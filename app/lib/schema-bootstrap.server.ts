import { resolveDatabaseConfig, resolvePostgresPoolOptions } from "./database-url";
import { runMigrations, runMigrationsInAutocommit, postgresMigrations } from "./migrations";

/**
 * Boot-time schema bootstrap.
 *
 * A serverless deployment cannot rely on somebody remembering to run a
 * migration command, and the Vercel CLI deliberately refuses to read secret
 * environment values, so the application applies its own idempotent schema on
 * first use.
 *
 * The work is memoised per server instance, so it runs once per cold start
 * and never on the request path afterwards.
 */

export type BootstrapState = "ok" | "skipped" | "failed";

let bootstrap: Promise<BootstrapState> | undefined;

/**
 * The bootstrap outcome, surfaced through the health endpoint.
 *
 * A getter is used rather than an exported mutable binding because a
 * bundler may snapshot the binding instead of tracking the assignment.
 */
let bootstrapState: BootstrapState = "skipped";

export function getBootstrapState(): BootstrapState {
  return bootstrapState;
}

/**
 * A tiny structured logger.
 *
 * The repository bans direct console use, so the bootstrap reports through
 * this instead of printing.
 */
function report(level: "info" | "error", message: string, detail?: unknown): void {
  const line = `[sentry] ${message}`;
  if (level === "error") process.stderr.write(`${line}${detail ? ` ${String(detail)}` : ""}\n`);
  else process.stdout.write(`${line}\n`);
}

async function applySchema(): Promise<BootstrapState> {
  const config = resolveDatabaseConfig(process.env);
  if (config.mode !== "postgres") return "skipped";
  const url = config.directConnectionString;
  if (!url) return "skipped";

  // A transaction-mode pooler (Supabase's port 6543) cannot run an explicit
  // transaction, so the migrations are applied in autocommit instead.
  const transactionPooler = url.includes(":6543");

  try {
    const { Pool } = await import("pg");
    const options = resolvePostgresPoolOptions(url);
    const pool = new Pool({
      connectionString: url,
      max: 1,
      ...(options.ssl ? { ssl: options.ssl } : {}),
      ...(options.poolMode === "transaction" ? { options: "-c statement_cache_mode=never" } : {}),
    } as never);
    try {
      if (transactionPooler) await runMigrationsInAutocommit(pool as never, postgresMigrations);
      else await runMigrations(pool as never, postgresMigrations);
      report("info", "database schema is up to date");
      return "ok";
    } finally {
      await pool.end();
    }
  } catch (error) {
    // A failed bootstrap must not take the whole application down; the error
    // is reported and the health endpoint shows the database as unavailable.
    report("error", "database schema bootstrap failed:", error instanceof Error ? error.message : error);
    return "failed";
  }
}

/** Applies the durable schema once per server instance. */
export function ensureDatabaseSchema(): Promise<BootstrapState> {
  if (!bootstrap) {
    bootstrap = applySchema().then(state => {
      bootstrapState = state;
      return state;
    });
  }
  return bootstrap;
}
