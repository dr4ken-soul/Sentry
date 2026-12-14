import { useState } from "react";

/**
 * Google sign-in control.
 *
 * Better Auth exposes social sign-in as a POST to `/auth/sign-in/social` with
 * the provider in the body; it returns the provider authorize URL to navigate
 * to. A plain link to `/auth/sign-in/social/google` is a GET and does not
 * start the flow.
 */
export function GoogleSignIn({ callbackPath = "/runs", label = "Sign in with Google" }: { callbackPath?: string; label?: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function signIn() {
    setPending(true);
    setError("");
    try {
      const response = await fetch("/auth/sign-in/social", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ provider: "google", callbackURL: `${window.location.origin}${callbackPath}` }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.url) {
        setError(data.message ?? "Google sign-in is not available yet.");
        return;
      }
      window.location.assign(data.url);
    } catch {
      setError("Could not start Google sign-in. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return <>
    <button type="button" className="btn" onClick={signIn} disabled={pending}>{pending ? "Opening Google…" : label}</button>
    {error && <span role="alert"> {error}</span>}
  </>;
}
