import { describe, expect, it } from "vitest";
import { PostgresRepository, type PostgresPool } from "./postgres-repository";
import type { Policy } from "./types";

const policy: Policy = { id: "p1", version: 1, name: "default", evidenceFallback: "HOLD", rules: { PAIR_ALLOWLIST: { enabled: false }, SIDE_ALLOWLIST: { enabled: false }, ORDER_TYPE_ALLOWLIST: { enabled: false }, MAX_BASE_QTY: { enabled: false }, MAX_LIMIT_NOTIONAL: { enabled: false }, CENTAUR_EVIDENCE_REQUIRED: { enabled: false }, CENTAUR_EVIDENCE_MAX_AGE: { enabled: false } } };

function stubPool(rows: Record<string, unknown>[] = []) {
  const queries: Array<{ text: string; values?: unknown[] }> = [];
  const pool: PostgresPool = {
    query: async (text, values) => { queries.push({ text, values }); return { rows, rowCount: rows.length }; },
    connect: async () => ({ query: async (text, values) => { queries.push({ text, values }); return { rows, rowCount: rows.length }; }, release: () => undefined }),
  };
  return { pool, queries };
}

describe("PostgresRepository", () => {
  it("keeps policy reads and updates owner scoped", async () => {
    const { pool, queries } = stubPool([{ id: "p1", owner_id: "owner-a", created_at: "now", updated_at: "now", configuration: policy }]);
    const repo = new PostgresRepository("postgresql://example/db", pool);
    expect(await repo.getPolicy("owner-b", "p1")).toBeNull();
    await repo.getPolicy("owner-a", "p1");
    expect(queries[1].text).toContain("owner_id = $2");
    expect(queries[1].values).toEqual(["p1", "owner-a"]);
    expect(queries[1].text).not.toContain("owner-a");
  });

  it("increments policy versions on update", async () => {
    const { pool } = stubPool([{ id: "p1", owner_id: "owner-a", created_at: "now", updated_at: "now", configuration: policy }]);
    const repo = new PostgresRepository("postgresql://example/db", pool);
    const result = await repo.updatePolicy("owner-a", "p1", { ...policy, version: 1 });
    expect(result?.policy.version).toBe(2);
  });

  it("deletes account rows in one transaction and parameterizes owner id", async () => {
    const { pool, queries } = stubPool();
    const repo = new PostgresRepository("postgresql://example/db", pool);
    await repo.deleteAccount("owner-a");
    expect(queries.some((q) => q.text === "BEGIN")).toBe(true);
    expect(queries.some((q) => q.text === "COMMIT")).toBe(true);
    expect(queries.filter((q) => q.text.includes("DELETE FROM")).map((q) => q.text)).toEqual([
      "DELETE FROM runs WHERE owner_id = $1",
      "DELETE FROM policies WHERE owner_id = $1",
      "DELETE FROM agents WHERE owner_id = $1",
      "DELETE FROM pair_candidate_imports WHERE owner_id = $1",
      "DELETE FROM pending_runs WHERE owner_id = $1",
      "DELETE FROM session WHERE \"userId\" = $1",
      "DELETE FROM account WHERE \"userId\" = $1",
      "DELETE FROM \"user\" WHERE id = $1",
    ]);
    expect(queries.every((q) => !q.text.includes("owner-a"))).toBe(true);
    expect(queries.filter((q) => q.text.includes("DELETE FROM")).every((q) => q.values?.[0] === "owner-a")).toBe(true);
  });
});