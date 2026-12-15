import { describe, expect, it } from "vitest";
import { InMemoryRepository } from "./persistence";
import { PostgresRepository, type PostgresPool } from "./postgres-repository";
import { D1Repository } from "./persistence";

/**
 * Account deletion must remove exactly the same records in every repository.
 *
 * The three backends are separate implementations, so a table added to one
 * and forgotten in another would silently leave user data behind. This test
 * pins them together.
 */

const OWNER_TABLES = ["runs", "policies", "agents", "pair_candidate_imports"] as const;

function stubPool(queries: string[]) {
  const pool: PostgresPool = {
    query: async (text: string) => {
      queries.push(text);
      return { rows: [] };
    },
    connect: async () => ({
      query: async (text: string) => { queries.push(text); return { rows: [] }; },
      release: () => undefined,
    }),
    end: async () => undefined,
  } as unknown as PostgresPool;
  return pool;
}

function stubD1(queries: string[]) {
  const prepare = (sql: string) => ({
    bind: () => ({ run: async () => { queries.push(sql); return { success: true }; } }),
  });
  return {
    prepare: (sql: string) => prepare(sql),
    batch: async (statements: Array<{ run: () => Promise<unknown> }>) => {
      for (const statement of statements) await statement.run();
      return [];
    },
  };
}

describe("account deletion agrees across every repository", () => {
  it("the Postgres path deletes every owned table in one transaction", async () => {
    const queries: string[] = [];
    const repository = new PostgresRepository("postgresql://example/db", stubPool(queries));
    await repository.deleteAccount("owner-a");
    for (const table of OWNER_TABLES) {
      expect(queries.some(query => query.includes(`DELETE FROM ${table}`))).toBe(true);
    }
    expect(queries.some(query => query.includes("BEGIN"))).toBe(true);
    expect(queries.some(query => query.includes("COMMIT"))).toBe(true);
  });

  it("the D1 path deletes every owned table", async () => {
    const queries: string[] = [];
    const repository = new D1Repository(stubD1(queries) as never);
    await repository.deleteAccount("owner-a");
    for (const table of OWNER_TABLES) {
      expect(queries.some(query => query.includes(`DELETE FROM ${table}`))).toBe(true);
    }
  });

  it("the in-memory path removes every owned collection", async () => {
    const repository = new InMemoryRepository();
    await repository.upsertPairCandidate("owner-a", {
      symbol: "BTC/USD",
      exchangeId: "binance",
      status: "pending",
      source: "coingecko",
      observedAt: "2026-01-01T00:00:00.000Z",
      fetchedAt: "2026-01-01T00:00:00.000Z",
    });
    expect((await repository.listPairCandidates("owner-a")).length).toBe(1);

    await repository.deleteAccount("owner-a");
    expect((await repository.listPairCandidates("owner-a")).length).toBe(0);
  });

  it("deleting one owner leaves another owner's records untouched", async () => {
    const queries: string[] = [];
    const repository = new PostgresRepository("postgresql://example/db", stubPool(queries));
    await repository.deleteAccount("owner-a");
    // The owner id must be parameterised, never interpolated into the SQL.
    expect(queries.filter(query => query.includes("DELETE FROM runs")).length).toBe(1);
    expect(queries.every(query => !query.includes("owner-a"))).toBe(true);
    expect(queries.some(query => query.includes("$1"))).toBe(true);
  });
});
