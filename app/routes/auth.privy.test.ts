import { beforeEach, describe, expect, it, vi } from "vitest";
import { action } from "./auth.privy";

const origin = "https://sentry-ten-gold.vercel.app";

function request(method: string, body?: unknown, headers: Record<string, string> = {}) {
  return new Request(`${origin}/auth/privy`, {
    method,
    headers: { origin, "content-type": "application/json", ...headers },
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("Privy session exchange route", () => {
  beforeEach(() => {
    vi.stubEnv("BETTER_AUTH_TRUSTED_ORIGINS", origin);
    vi.stubEnv("PRIVY_APP_ID", "test-privy-app");
    vi.stubEnv("PRIVY_APP_SECRET", "test-privy-secret");
  });

  it("rejects a cross-origin token exchange", async () => {
    const response = await action({ request: new Request(`${origin}/auth/privy`, {
      method: "POST",
      headers: { origin: "https://attacker.example", "content-type": "application/json" },
      body: JSON.stringify({ accessToken: "not-a-token" }),
    }), params: {}, context: {} } as never);
    expect(response.status).toBe(403);
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("rejects unsupported methods", async () => {
    const response = await action({ request: request("PUT"), params: {}, context: {} } as never);
    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toBe("POST, DELETE");
  });

  it("requires JSON and rejects an oversized body", async () => {
    const wrongType = await action({ request: request("POST", "not-json", { "content-type": "text/plain" }), params: {}, context: {} } as never);
    expect(wrongType.status).toBe(415);

    const oversized = await action({ request: request("POST", { accessToken: "x".repeat(20_000) }), params: {}, context: {} } as never);
    expect(oversized.status).toBe(413);
  });

  it("rejects an invalid token without issuing a cookie", async () => {
    const response = await action({ request: request("POST", { accessToken: "not-a-token" }), params: {}, context: {} } as never);
    expect(response.status).toBe(401);
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("clears the Sentry session cookie on a same-origin sign-out", async () => {
    const response = await action({ request: request("DELETE"), params: {}, context: {} } as never);
    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toContain("sentry_privy_session=;");
  });
});
