import { describe, expect, it } from "vitest";
import { postgresMigrations } from "./migrations";
import { resolveDatabaseConfig } from "./database-url";

/**
 * The Postgres schema must contain every table the repository writes to.
 *
 * A table that exists in a D1/SQLite migration but not in the Postgres
 * migration fails at runtime with "relation does not exist" instead of at
 * deploy time, so it is pinned here.
 */
const REQUIRED_TABLES = [
  "user",
  "session",
  "account",
  "verification",
  "policies",
  "runs",
  "agents",
  "pair_candidate_imports",
];

const schemaSql = () => postgresMigrations.map(migration => migration.sql).join("\n").toLowerCase();

describe("Postgres schema completeness", () => {
  it("creates every table the repository uses", () => {
    const sql = schemaSql();
    for (const table of REQUIRED_TABLES) {
      // "user" is a reserved word and is created with quotes.
      const quoted = table.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      expect(sql).toMatch(new RegExp('create table if not exists "?' + quoted + '"?\\s*\\('));
    }
  });

  it("indexes the owner columns the owner-scoped queries rely on", () => {
    const sql = schemaSql();
    for (const index of [
      "idx_policies_owner",
      "idx_runs_owner",
      "idx_agents_owner",
      "idx_pair_candidate_imports_owner",
    ]) {
      expect(sql).toContain(index);
    }
  });

  it("reports a configured Supabase database as a durable database", () => {
    const config = resolveDatabaseConfig({
      DATABASE_URL: "postgresql://postgres.abc:secret@aws-0-eu-central-1.pooler.supabase.com:6543/postgres",
    });
    expect(config.mode).toBe("postgres");
    expect(config.provider).toBe("supabase");
  });
});
