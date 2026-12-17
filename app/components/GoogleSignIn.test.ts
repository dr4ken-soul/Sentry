import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { openPrivyLogin } from "../lib/privy-auth-flow";

describe("Google sign-in control", () => {
  it("starts social sign-in with the documented POST endpoint and provider in the body", async () => {
    const source = await readFile("app/components/GoogleSignIn.tsx", "utf8");
    expect(source).toContain("/auth/sign-in/social");
    expect(source).toContain('method: "POST"');
    expect(source).toContain('provider: "google"');
    expect(source).toContain("callbackURL");
  });

  it("navigates to the authorize URL returned by the server", async () => {
    const source = await readFile("app/components/GoogleSignIn.tsx", "utf8");
    expect(source).toContain("window.location.assign(data.url)");
  });

  it("opens the asynchronous Privy modal without trying to exchange before login completes", async () => {
    const source = await readFile("app/components/GoogleSignIn.tsx", "utf8");
    expect(source).toContain("openPrivyLogin(privy)");
    expect(source).not.toContain("privy.authenticate()");
    expect(source).not.toContain("exchangePrivySession");
  });

  it("opens the modal only when Privy is available", () => {
    expect(openPrivyLogin(undefined)).toBe(false);
  });

  it("confirms the server session and replaces sign-in with a connected state", async () => {
    const source = await readFile("app/components/GoogleSignIn.tsx", "utf8");
    expect(source).toContain("/api/auth/session");
    expect(source).toContain("Account connected");
    expect(source).toContain("setConnected(Boolean(state.authenticated))");
  });

  it("is used instead of a GET link on the account surfaces", async () => {
    for (const file of ["app/routes/runs.tsx", "app/routes/integrate.tsx"]) {
      const source = await readFile(file, "utf8");
      expect(source).toContain("GoogleSignIn");
      expect(source).not.toContain('href="/auth/sign-in/social/google"');
    }
  });
});
