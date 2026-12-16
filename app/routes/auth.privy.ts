import type { Route } from "./+types/auth.privy";
import { privyConfigured, privySessionCookie, clearedPrivySessionCookie, privySessionSecret, verifyPrivyAccessToken } from "~/lib/privy.server";
import { privyVerifier } from "~/lib/privy-verifier.server";
import { requireSameOrigin } from "~/lib/security-guards";

const MAX_TOKEN_LENGTH = 16_384;

/**
 * Exchanges a verified Privy access token for Sentry's signed session cookie.
 *
 * The browser completes a Privy login (Google or email OTP), then posts the
 * access token here. The token is verified server-side against Privy's
 * signing key before anything is issued; an unverifiable token gets 401.
 */
export async function action({ request }: Route.ActionArgs) {
  const method = request.method.toUpperCase();
  if (method !== "POST" && method !== "DELETE") {
    return Response.json({ error: "Method not allowed" }, { status: 405, headers: { allow: "POST, DELETE" } });
  }
  const origin = requireSameOrigin(request);
  if (origin) return origin;
  if (!privyConfigured()) return Response.json({ error: "Privy is not configured" }, { status: 503 });
  if (method === "DELETE") {
    return Response.json({ signedOut: true }, { headers: { "set-cookie": clearedPrivySessionCookie(process.env.NODE_ENV === "production"), "cache-control": "no-store" } });
  }
  const contentType = request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase();
  if (contentType !== "application/json") {
    return Response.json({ error: "Content-Type must be application/json" }, { status: 415 });
  }
  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_TOKEN_LENGTH + 128) {
    return Response.json({ error: "Request body too large" }, { status: 413 });
  }
  const raw = await request.text();
  if (raw.length > MAX_TOKEN_LENGTH + 128) {
    return Response.json({ error: "Request body too large" }, { status: 413 });
  }
  const body = JSON.parse(raw) as { accessToken?: unknown };
  const accessToken = typeof body.accessToken === "string" ? body.accessToken : "";
  if (!accessToken || accessToken.length > MAX_TOKEN_LENGTH) {
    return Response.json({ error: "Invalid or expired Privy token" }, { status: 401 });
  }
  const verifier = privyVerifier();
  const identity = verifier ? await verifyPrivyAccessToken(verifier, accessToken) : null;
  if (!identity) return Response.json({ error: "Invalid or expired Privy token" }, { status: 401 });
  const secret = privySessionSecret();
  if (!secret) return Response.json({ error: "Privy session signing is unavailable" }, { status: 503 });
  return Response.json(
    { authenticated: true, userId: identity.userId },
    { headers: { "set-cookie": privySessionCookie(identity, secret, process.env.NODE_ENV === "production"), "cache-control": "no-store" } },
  );
}
