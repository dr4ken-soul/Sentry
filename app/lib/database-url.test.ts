import { describe, expect, it } from "vitest";
import { redactConnectionString, resolveDatabaseConfig } from "./database-url";

describe("resolveDatabaseConfig", () => {
  it("selects postgres and prefers an unpooled URL for direct access", () => {
    const result = resolveDatabaseConfig({
      DATABASE_URL: "postgresql://pooled/db",
      DATABASE_URL_UNPOOLED: "postgresql://direct/db",
    });
    expect(result).toMatchObject({
      mode: "postgres",
      connectionString: "postgresql://pooled/db",
      directConnectionString: "postgresql://direct/db",
    });
  });

  it("selects sqlite for the auth path when DATABASE_URL is absent", () => {
    const result = resolveDatabaseConfig({ AUTH_DATABASE_PATH: "/tmp/auth.sqlite" });
    expect(result).toEqual({
      mode: "sqlite",
      connectionString: "/tmp/auth.sqlite",
      reason: "AUTH_DATABASE_PATH configured without DATABASE_URL",
    });
  });

  it("falls back to memory and explains why", () => {
    const result = resolveDatabaseConfig({});
    expect(result.mode).toBe("memory");
    expect(result.reason).toBe("no durable database configured");
  });
});

describe("redactConnectionString", () => {
  it("does not expose credentials", () => {
    const summary = redactConnectionString("postgresql://test-user@db.example.com/sentry");
    expect(summary).toBe("postgresql://db.example.com/sentry");
    expect(summary).not.toContain("test-user");
  });

  it("handles malformed URLs without leaking their contents", () => {
    const summary = redactConnectionString("not a url value");
    expect(summary).not.toContain("value");
  });
});
