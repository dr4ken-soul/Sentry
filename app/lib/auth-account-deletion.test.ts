import { describe, expect, it } from "vitest";
import { PostgresRepository, type PostgresPool } from "./postgres-repository";

function authAwarePool() {
  const users = new Set(["owner-a", "owner-b"]);
  const sessions = new Set(["session-a", "session-b"]);
  const accounts = new Set(["account-a", "account-b"]);
  const queries: Array<{ text: string; values?: unknown[] }> = [];
  const pool: PostgresPool = {
    query: async (text, values) => { queries.push({ text, values }); return { rows: [], rowCount: 0 }; },
    connect: async () => ({
      query: async (text, values) => {
        queries.push({ text, values });
        if (text.startsWith("DELETE FROM session") && values?.[0] === "owner-a") sessions.delete("session-a");
        if (text.startsWith("DELETE FROM account") && values?.[0] === "owner-a") accounts.delete("account-a");
        if (text.startsWith("DELETE FROM \"user\"") && values?.[0] === "owner-a") users.delete("owner-a");
        return { rows: [], rowCount: 1 };
      },
      release: () => undefined,
    }),
  };
  return { pool, queries, users, sessions, accounts };
}

describe("Better Auth account deletion", () => {
  it("removes the auth user, sessions and accounts in the same transaction as Sentry rows", async () => {
    const state = authAwarePool();
    const repository = new PostgresRepository("postgresql://example/db", state.pool);
    await repository.deleteAccount("owner-a");
    expect(state.users.has("owner-a")).toBe(false);
    expect(state.sessions.has("session-a")).toBe(false);
    expect(state.accounts.has("account-a")).toBe(false);
    expect(state.users.has("owner-b")).toBe(true);
    expect(state.sessions.has("session-b")).toBe(true);
    expect(state.accounts.has("account-b")).toBe(true);
    expect(state.queries.some(q => q.text === "BEGIN")).toBe(true);
    expect(state.queries.some(q => q.text === "COMMIT")).toBe(true);
  });
});
