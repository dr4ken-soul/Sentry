import type { PrivyInterface } from "@privy-io/react-auth";

/**
 * Opens Privy's login modal when the provider is available.
 *
 * Privy's `login()` returns after opening the modal; the asynchronous
 * completion is observed by `PrivyBridge`, which exchanges the resulting
 * access token for Sentry's session cookie.
 */
export function openPrivyLogin(privy: PrivyInterface | undefined): boolean {
  if (!privy) return false;
  privy.login();
  return true;
}
