import { useEffect, useRef, useState, type ReactNode } from "react";
import { PrivyProvider, usePrivy } from "@privy-io/react-auth";
import { exchangePrivySession, privyAccessToken } from "~/lib/privy-client";

export const EXCHANGED_PRIVY_SESSION_KEY = "sentry.privy.exchangedSession";

/**
 * Mounts Privy on the client only.
 *
 * The React SDK depends on browser APIs, so it must never run during SSR.
 * When `appId` is absent (local development or a deployment without Privy)
 * this renders the children unchanged and the existing auth path stays in
 * effect.
 */
export function PrivyRoot({ appId, children }: { appId?: string; children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted || !appId) return <>{children}</>;
  return (
    <PrivyProvider
      appId={appId}
      config={{
        loginMethods: ["google", "email"],
        // Sentry is a review gate, not a wallet app: no embedded wallet.
        appearance: { theme: "light", accentColor: "#B23A2E" },
      }}
    >
      <PrivyBridge>{children}</PrivyBridge>
    </PrivyProvider>
  );
}

/**
 * Publishes the live Privy instance on `window` (so non-hook modules can open
 * the modal) and exchanges the access token once when Privy becomes
 * authenticated. The one-time marker prevents an authenticated Privy session
 * from causing an exchange/reload loop after navigation.
 */
function PrivyBridge({ children }: { children: ReactNode }) {
  const privy = usePrivy();
  const latest = useRef(privy);
  latest.current = privy;
  const exchanging = useRef(false);

  useEffect(() => {
    window.__sentryPrivy = latest.current;
    return () => { delete window.__sentryPrivy; };
  });

  useEffect(() => {
    if (!privy.ready || !privy.authenticated || exchanging.current) return;
    const userId = privy.user?.id;
    if (!userId) return;
    if (sessionStorage.getItem(EXCHANGED_PRIVY_SESSION_KEY) === userId) return;
    exchanging.current = true;
    void (async () => {
      const token = await privyAccessToken();
      const ok = token ? await exchangePrivySession(token) : false;
      if (ok) {
        sessionStorage.setItem(EXCHANGED_PRIVY_SESSION_KEY, userId);
        window.location.reload();
      } else {
        exchanging.current = false;
      }
    })();
  }, [privy.ready, privy.authenticated, privy.user?.id]);

  return <>{children}</>;
}
