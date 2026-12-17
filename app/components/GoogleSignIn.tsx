import { useEffect, useState } from "react";
import { openPrivyLogin } from "~/lib/privy-auth-flow";
import "~/lib/privy-window";

/**
 * Account sign-in control.
 *
 * When Privy is configured, the button opens the Privy modal (Google sign-in
 * and email OTP). The asynchronous login completion is handled by
 * `PrivyBridge`, which exchanges the Privy access token for Sentry's signed
 * session cookie. Without Privy it falls back to Better Auth's Google flow.
 *
 * After the server confirms a session, the control becomes a durable
 * `Account connected` confirmation instead of continuing to invite sign-in.
 */
export function GoogleSignIn({ callbackPath = "/runs", label = "Sign in or create account" }: { callbackPath?: string; label?: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    let active = true;
    async function confirmSession() {
      try {
        const response = await fetch("/api/auth/session", {
          headers: { accept: "application/json" },
          credentials: "same-origin",
          cache: "no-store",
        });
        const state = await response.json().catch(() => ({ authenticated: false }));
        if (active) setConnected(Boolean(state.authenticated));
      } catch {
        if (active) setConnected(false);
      }
    }
    void confirmSession();
    return () => { active = false; };
  }, []);

  async function signIn() {
    setPending(true);
    setError("");
    try {
      const privy = typeof window !== "undefined" ? window.__sentryPrivy : undefined;
      if (openPrivyLogin(privy)) {
        // The modal owns the interaction until Privy reports completion.
        // `PrivyBridge` performs the token exchange and reloads the page.
        return;
      }
      const response = await fetch("/auth/sign-in/social", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ provider: "google", callbackURL: `${window.location.origin}${callbackPath}` }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.url) {
        setError(data.message ?? "Sign-in is not available yet.");
        setPending(false);
        return;
      }
      window.location.assign(data.url);
    } catch {
      setError("Could not start sign-in. Check your connection and try again.");
      setPending(false);
    }
  }

  if (connected) {
    return <span className="account-inline-status" role="status"><span className="account-dot" aria-hidden="true" />Account connected</span>;
  }

  return <>
    <button type="button" className="btn" onClick={signIn} disabled={pending}>{pending ? "Opening sign-in…" : label}</button>
    {error && <span role="alert"> {error}</span>}
  </>;
}
