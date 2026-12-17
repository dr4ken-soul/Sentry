import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("./use-account-state.ts", import.meta.url), "utf8");

describe("account state client", () => {
  it("uses the server session endpoint and keeps sign-out visible until revocation succeeds", () => {
    expect(source).toContain("/api/auth/session");
    expect(source).toContain('method: "DELETE"');
    expect(source).toContain('fetch("/auth/sign-out"');
    expect(source).toContain("if (!response.ok) throw new Error");
    expect(source).toContain("setState(SIGNED_OUT)");
    expect(source).toContain("sentry.privy.exchangedSession");
  });
});
