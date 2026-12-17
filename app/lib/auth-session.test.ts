import { describe, expect, it } from "vitest";
import { resolveAccountSession } from "./auth-session";

const request = (cookie = "") => new Request("https://sentry-ten-gold.vercel.app/api/auth/session", {
  headers: cookie ? { cookie } : {},
});

describe("account session state", () => {
  it("reports an unauthenticated browser without exposing an owner id", async () => {
    const state = await resolveAccountSession(request(), {
      readPrivy: () => null,
      readBetterAuth: async () => null,
    });

    expect(state).toEqual({ authenticated: false, provider: null });
  });

  it("reports a verified Privy session", async () => {
    const state = await resolveAccountSession(request("sentry_privy_session=valid"), {
      readPrivy: () => ({ userId: "privy-user-1" }),
      readBetterAuth: async () => null,
    });

    expect(state).toEqual({ authenticated: true, provider: "privy" });
  });

  it("falls back to the Better Auth session when there is no Privy session", async () => {
    const state = await resolveAccountSession(request(), {
      readPrivy: () => null,
      readBetterAuth: async () => ({ user: { id: "better-user-1" } }),
    });

    expect(state).toEqual({ authenticated: true, provider: "better-auth" });
  });
});
