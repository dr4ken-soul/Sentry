import type { Route } from "./+types/auth.privy";
import { privyConfigured, privySessionCookie, clearedPrivySessionCookie, privySessionSecret, verifyPrivyAccessToken } from "~/lib/privy.server";
import { privyVerifier } from "~/lib/privy-verifier.server";

/**
 * Exchanges a verified Privy access token for Sentry's signed session cookie.
 *
 * The browser completes a Privy login (Google or email OTP), then posts the
 * access token here. The token is verified server-side against Privy's
 * signing key before anything is issued; an unverifiable token gets 401.
 */
export async function action({ request }: Route.ActionArgs) {
  if (!privyConfigured()) return Response.json({ error: "Privy is not configured" }, { status: 503 });
  if (request.method === "DELETE") {
    return Response.json({ signedOut: true }, { headers: { "set-cookie": clearedPrivySessionCookie(process.env.NODE_ENV === "production"), "cache-control": "no-store" } });
  }
  const body = await request.json().catch(() => ({})) as { accessToken?: unknown };
  const accessToken = typeof body.accessToken === "string" ? body.accessToken : "";
  const verifier = privyVerifier();
  const identity = verifier ? await verifyPrivyAccessToken(verifier, accessToken) : null;
  if (!identity) return Response.json({ error: "Invalid or expired Privy token" }, { status: 401 });
  const secret = privySessionSecret();
  return Response.json(
    { authenticated: true, userId: identity.userId },
    { headers: { "set-cookie": privySessionCookie(identity, secret, process.env.NODE_ENV === "production"), "cache-control": "no-store" } },
  );
}
