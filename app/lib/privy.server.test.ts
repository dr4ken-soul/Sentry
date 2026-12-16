import { describe, expect, it } from "vitest";
import {
  PRIVY_SESSION_COOKIE,
  createPrivySessionValue,
  readPrivySessionValue,
  verifyPrivyAccessToken,
} from "./privy.server";

function jwt(payload: Record<string, unknown>): string {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${encode({ alg: "ES256" })}.${encode(payload)}.signature`;
}

describe("Privy session verification", () => {
  it("accepts a token only after the verifier confirms its user id", async () => {
    const token = jwt({ sub: "privy-user-1", exp: Math.floor(Date.now() / 1000) + 60 });
    const identity = await verifyPrivyAccessToken({
      async verifyAccessToken() { return { user_id: "privy-user-1" }; },
    }, token);
    expect(identity).toEqual({ userId: "privy-user-1", email: undefined });
  });

  it("rejects a token when verification fails", async () => {
    const token = jwt({ sub: "privy-user-1", exp: Math.floor(Date.now() / 1000) + 60 });
    const identity = await verifyPrivyAccessToken({
      async verifyAccessToken() { throw new Error("invalid"); },
    }, token);
    expect(identity).toBeNull();
  });

  it("rejects an expired token before calling the verifier", async () => {
    let called = false;
    const token = jwt({ sub: "privy-user-1", exp: 1 });
    const identity = await verifyPrivyAccessToken({
      async verifyAccessToken() { called = true; return { user_id: "privy-user-1" }; },
    }, token);
    expect(identity).toBeNull();
    expect(called).toBe(false);
  });
});

describe("Privy signed session cookie", () => {
  it("round-trips the owner id and rejects tampering", () => {
    const value = createPrivySessionValue({ userId: "privy-user-1" }, "secret", 60_000, 1_000);
    expect(readPrivySessionValue(value, "secret", 2_000)?.userId).toBe("privy-user-1");
    expect(readPrivySessionValue(`${value}x`, "secret", 2_000)).toBeNull();
    expect(readPrivySessionValue(value, "wrong-secret", 2_000)).toBeNull();
  });

  it("uses a dedicated HttpOnly cookie name", () => {
    expect(PRIVY_SESSION_COOKIE).toBe("sentry_privy_session");
  });
});
