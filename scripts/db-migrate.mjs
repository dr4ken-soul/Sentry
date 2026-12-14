#!/usr/bin/env node
/**
 * Applies the Postgres schema to the configured durable database.
 *
 * Migrations must run on a session/direct connection: Supabase's transaction
 * pooler (port 6543) is PgBouncer in transaction mode and cannot run the
 * multi-statement DDL or the bookkeeping transaction this runner uses.
 *
 * Usage:
 *   DATABASE_URL=... DATABASE_URL_UNPOOLED=... npm run db:migrate
 */
import { Pool } from "pg";
import { runMigrations, postgresMigrations } from "../app/lib/migrations.ts";
import { resolvePostgresPoolOptions } from "../app/lib/database-url.ts";

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DIRECT_DATABASE_URL || process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL_UNPOOLED (or DATABASE_URL) is required to run migrations.");
}
if (url.includes(":6543") && !process.env.DATABASE_URL_UNPOOLED && !process.env.DIRECT_DATABASE_URL) {
  throw new Error("Refusing to run migrations through the Supabase transaction pooler (:6543). Set DATABASE_URL_UNPOOLED to a session-mode URL on port 5432.");
}

const options = resolvePostgresPoolOptions(url);
const pool = new Pool({
  connectionString: url,
  max: 1,
  ...(options.ssl ? { ssl: options.ssl } : {}),
});

try {
  const applied = await runMigrations(pool, postgresMigrations);
  console.log(`Applied ${applied.length} migration(s): ${applied.map(m => m.id).join(", ") || "none"}`);
} finally {
  await pool.end();
}
