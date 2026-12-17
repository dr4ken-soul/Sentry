import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("./api.auth.session.ts", import.meta.url), "utf8");

describe("account session route", () => {
  it("reports only server-confirmed state and sets no-store caching", () => {
    expect(source).toContain("resolveAccountSession");
    expect(source).toContain("cache-control");
    expect(source).toContain("no-store");
    expect(source).not.toContain("userId");
    expect(source).not.toContain("email");
  });
});
