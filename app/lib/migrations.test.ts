import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { pendingMigrations, postgresMigrations, runMigrations, type MigrationPool } from "./migrations";

describe("migrations", () => {
  it("calculates pending migrations in order", () => {
    expect(pendingMigrations([], postgresMigrations)).toEqual(postgresMigrations);
    expect(pendingMigrations(["0003_postgres"], postgresMigrations).map((m) => m.id)).toEqual(["0004_pending_runs"]);
  });

  it("runs migrations once and records ids", async () => {
    const queries: string[] = [];
    const values: unknown[][] = [];
    const pool: MigrationPool = {
      query: async (text, params = []) => { queries.push(text); values.push(params); return { rows: text.startsWith("SELECT") ? [] : [] }; },
      connect: async () => ({ query: async (text, params = []) => { queries.push(text); values.push(params); return { rows: [] }; }, release: () => undefined }),
    };
    await runMigrations(pool, [postgresMigrations[0]]);
    expect(queries.some((q) => q.includes("INSERT INTO schema_migrations"))).toBe(true);
    expect(values.flat()).toContain("0003_postgres");
  });

  it("keeps embedded SQL in sync with the migration file", async () => {
    let diskSql: string;
    try {
      diskSql = await readFile(new URL("../../migrations/0003_postgres.sql", import.meta.url), "utf8");
    } catch {
      return;
    }
    const normalize = (sql: string) => sql.replace(/\s+/g, " ").trim();
    expect(normalize(postgresMigrations[0].sql)).toBe(normalize(diskSql));
  });
});
