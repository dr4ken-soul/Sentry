import { describe, expect, it } from "vitest";
import { D1Repository, type D1DatabaseLike } from "./persistence";

describe("D1 account deletion", () => {
  it("deletes the owner's pair candidates in the same account-deletion batch", async () => {
    const statements: Array<{ query: string; values: unknown[] }> = [];
    const db: D1DatabaseLike = {
      prepare(query: string) {
        let values: unknown[] = [];
        const statement = {
          bind(...next: unknown[]) {
            values = next;
            statements.push({ query, values });
            return statement;
          },
          first: async () => null,
          all: async () => ({ results: [] }),
          run: async () => ({ success: true }),
        };
        return statement;
      },
      batch: async (batch) => {
        for (const statement of batch) await statement.run();
        return [];
      },
    };
    const repository = new D1Repository(db);

    await repository.deleteAccount("owner-a");

    const candidateDelete = statements.find(statement => statement.query.includes("pair_candidate_imports"));
    expect(candidateDelete).toBeDefined();
    expect(candidateDelete?.values).toEqual(["owner-a"]);
    const pendingDelete = statements.find(statement => statement.query.includes("pending_runs"));
    expect(pendingDelete).toBeDefined();
    expect(pendingDelete?.values).toEqual(["owner-a"]);
    // Every Sentry-owned table is scoped by owner_id; the Better Auth rows are
    // deleted by their own keys in the same batch.
    const ownedDeletes = statements.filter(statement => !/FROM (session|account|verification|"user")/.test(statement.query));
    expect(ownedDeletes.length).toBeGreaterThanOrEqual(5);
    expect(ownedDeletes.every(statement => statement.query.includes("owner_id=?"))).toBe(true);
  });
});
