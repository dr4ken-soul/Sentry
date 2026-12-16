import { describe, expect, it, vi } from "vitest";
import { openPrivyLogin } from "./privy-auth-flow";

describe("Privy login flow", () => {
  it("opens the Privy modal when the provider is ready", () => {
    const login = vi.fn();
    expect(openPrivyLogin({ login } as never)).toBe(true);
    expect(login).toHaveBeenCalledOnce();
  });

  it("keeps the Better Auth fallback when Privy is unavailable", () => {
    expect(openPrivyLogin(undefined)).toBe(false);
  });
});
