import "~/lib/privy-window";
import { useCallback, useEffect, useState } from "react";

export type PublicAccountState = {
  authenticated: boolean;
  provider: "privy" | "better-auth" | null;
};

export type AccountStateController = {
  state: PublicAccountState;
  loading: boolean;
  error: string;
  refresh: () => Promise<boolean>;
  signOut: () => Promise<boolean>;
};

const SIGNED_OUT: PublicAccountState = { authenticated: false, provider: null };

/**
 * Owns the browser-visible account state. The server cookie is authoritative;
 * Privy's client-side session is used only to end the provider session during
 * sign-out and to clear the one-time exchange marker.
 */
export function useAccountState(): AccountStateController {
  const [state, setState] = useState<PublicAccountState>(SIGNED_OUT);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth/session", {
        headers: { accept: "application/json" },
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!response.ok) throw new Error("Could not confirm account status.");
      const next = await response.json() as PublicAccountState;
      setState({
        authenticated: Boolean(next.authenticated),
        provider: next.provider ?? null,
      });
      return Boolean(next.authenticated);
    } catch {
      setError("Could not confirm account status. Please try again.");
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      // End the hosted-provider session first. Local cookie revocation is
      // still required and remains the source of truth for Sentry access.
      const privy = typeof window !== "undefined" ? window.__sentryPrivy : undefined;
      if (privy) await privy.logout().catch(() => undefined);
      const response = state.provider === "better-auth"
        ? await fetch("/auth/sign-out", { method: "POST", credentials: "same-origin", cache: "no-store" })
        : await fetch("/auth/privy", { method: "DELETE", credentials: "same-origin", cache: "no-store" });
      if (!response.ok) throw new Error("Could not sign out.");
      sessionStorage.removeItem("sentry.privy.exchangedSession");
      setState(SIGNED_OUT);
      return true;
    } catch {
      setError("Could not sign out. Please try again.");
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { state, loading, error, refresh, signOut };
}
