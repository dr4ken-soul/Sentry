import { describe, expect, it } from "vitest";
import { resolveAuthSecret } from "./auth.server";

describe("production auth secret", () => {
  it("fails closed when production secret is absent", () => {
    expect(() => resolveAuthSecret({ NODE_ENV: "production" })).toThrow(/BETTER_AUTH_SECRET/);
  });

  it("never uses the development fallback in production", () => {
    expect(() => resolveAuthSecret({ NODE_ENV: "production", BETTER_AUTH_SECRET: "" })).toThrow();
  });

  it("allows an explicit development secret", () => {
    expect(resolveAuthSecret({ NODE_ENV: "development", BETTER_AUTH_SECRET: "test" })).toBe("test");
  });
});
