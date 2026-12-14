import { describe, expect, it } from "vitest";
import { DatabaseSync } from "node:sqlite";
import { AUTH_SCHEMA_SQL, ensureAuthSchema } from "./auth-schema.server";

describe("auth schema bootstrap", () => {
  it("creates the Better Auth tables on a fresh database", () => {
    const database = new DatabaseSync(":memory:");
    ensureAuthSchema(database);
    const tables = database
      .prepare("select name from sqlite_master where type = 'table'")
      .all()
      .map(row => String((row as { name: string }).name));
    for (const expected of ["user", "session", "account", "verification"]) {
      expect(tables).toContain(expected);
    }
    database.close();
  });

  it("is safe to run repeatedly against an existing database", () => {
    const database = new DatabaseSync(":memory:");
    ensureAuthSchema(database);
    expect(() => ensureAuthSchema(database)).not.toThrow();
    database.close();
  });

  it("declares unique constraints that Better Auth requires", () => {
    expect(AUTH_SCHEMA_SQL).toContain('"email" text not null unique');
    expect(AUTH_SCHEMA_SQL).toContain('"token" text not null unique');
  });
});
