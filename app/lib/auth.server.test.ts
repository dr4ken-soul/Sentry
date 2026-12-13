import { describe, expect, it } from "vitest";
import { resolveAuthDatabasePath } from "./auth.server";

describe("auth database path", () => {
  it("uses writable scratch storage in a serverless production runtime", () => {
    expect(resolveAuthDatabasePath({ NODE_ENV: "production" })).toMatch(/^\/tmp\//);
  });

  it("keeps the local development database inside the ignored data directory", () => {
    expect(resolveAuthDatabasePath({ NODE_ENV: "development" })).toBe(".data/sentry.sqlite");
  });

  it("honors an explicit configured path", () => {
    expect(resolveAuthDatabasePath({ AUTH_DATABASE_PATH: "/custom/auth.sqlite" })).toBe("/custom/auth.sqlite");
  });
});
