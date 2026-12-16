/**
 * The browser's Privy access-token helper.
 *
 * `@privy-io/react-auth` must never be imported into the SSR bundle, so this
 * module only exposes plain functions. The provider is mounted client-side by
 * `PrivyRoot`, and the active Privy instance is stashed on `window` so the
 * sign-in control can read the access token after a successful login.
 */
import type { PrivyInterface } from "@privy-io/react-auth";

declare global {
  interface Window {
    __sentryPrivy?: PrivyInterface;
  }
}

/** Reads the current Privy access token, or "" when there is no session. */
export async function privyAccessToken(): Promise<string> {
  const privy = typeof window === "undefined" ? undefined : window.__sentryPrivy;
  if (!privy) return "";
  return (await privy.getAccessToken().catch(() => null)) ?? "";
}

/**
 * Exchanges a Privy access token for Sentry's signed session cookie.
 *
 * The server verifies the token against Privy's key before issuing anything;
 * a 401 means the token was invalid or expired and the user must sign in again.
 */
export async function exchangePrivySession(accessToken: string): Promise<boolean> {
  const response = await fetch("/auth/privy", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ accessToken }),
  });
  return response.ok;
}
