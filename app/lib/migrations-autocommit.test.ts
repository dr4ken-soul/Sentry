import { describe, expect, it } from "vitest";
import { runMigrationsInAutocommit, type MigrationPool } from "./migrations";

describe("migrations without an explicit transaction", () => {
  it("applies each pending migration and records its id", async () => {
    const queries: string[] = [];
    const values: unknown[][] = [];
    const pool: MigrationPool = {
      query: async (text, params = []) => {
        queries.push(text);
        values.push(params);
        return { rows: [] };
      },
      connect: async () => ({ query: async () => ({ rows: [] }), release: () => undefined }),
    };

    await runMigrationsInAutocommit(pool, [{ id: "0003_postgres", file: "0003_postgres.sql", sql: "CREATE TABLE IF NOT EXISTS runs (id TEXT);" }]);

    // No explicit transaction: PgBouncer in transaction mode rejects those.
    expect(queries.some(query => query.includes("BEGIN"))).toBe(false);
    expect(queries.some(query => query.includes("COMMIT"))).toBe(false);
    expect(queries.some(query => query.includes("CREATE TABLE IF NOT EXISTS runs"))).toBe(true);
    expect(queries.some(query => query.includes("INSERT INTO schema_migrations"))).toBe(true);
    expect(values.flat()).toContain("0003_postgres");
  });

  it("skips migrations that were already applied", async () => {
    const queries: string[] = [];
    const pool: MigrationPool = {
      query: async (text) => {
        queries.push(text);
        return { rows: text.startsWith("SELECT") ? [{ id: "0003_postgres" }] : [] };
      },
      connect: async () => ({ query: async () => ({ rows: [] }), release: () => undefined }),
    };
    await runMigrationsInAutocommit(pool, [{ id: "0003_postgres", file: "0003_postgres.sql", sql: "CREATE TABLE runs (id TEXT);" }]);
    expect(queries.some(query => query.includes("CREATE TABLE runs"))).toBe(false);
  });
});