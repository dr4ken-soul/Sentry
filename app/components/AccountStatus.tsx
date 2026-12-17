import { useEffect } from "react";
import { useAccountState } from "~/lib/use-account-state";
import "~/lib/privy-window";

/**
 * Global account status shown in the persistent navigation. The state is
 * resolved from the server-owned cookie, so it survives route changes and
 * full reloads. Sign-out disappears only after local revocation succeeds.
 */
export function AccountStatus() {
  const { state, loading, error, refresh, signOut } = useAccountState();

  useEffect(() => {
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refresh]);

  if (loading && !state.authenticated) {
    return <span className="account-status" aria-live="polite">Checking account…</span>;
  }

  if (!state.authenticated) {
    return error ? (
      <span className="account-status error" role="alert">{error}</span>
    ) : null;
  }

  return (
    <div className="account-status-group">
      <span className="account-status connected" role="status">
        <span className="account-dot" aria-hidden="true" />
        Account connected
      </span>
      <button
        type="button"
        className="btn secondary account-signout"
        onClick={() => void signOut()}
        disabled={loading}
      >
        {loading ? "Signing out…" : "Sign out"}
      </button>
    </div>
  );
}
