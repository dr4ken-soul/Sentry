import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Privy authentication for Sentry.
 *
 * Privy owns the OAuth dance (Google sign-in and email OTP), so Sentry never
 * needs its own Google consent screen. After the browser completes a Privy
 * login, the client sends the Privy access token here; the server verifies it
 * and issues a first-party, HMAC-signed session cookie so ordinary document
 * requests and form posts are authenticated exactly like a session cookie.
 *
 * Everything is inert unless both `PRIVY_APP_ID` and `PRIVY_APP_SECRET` are
 * configured, so the existing Better Auth path keeps working unchanged.
 */

export const PRIVY_SESSION_COOKIE = "sentry_privy_session";

export interface PrivyEnvironment {
  PRIVY_APP_ID?: string;
  PRIVY_APP_SECRET?: string;
  BETTER_AUTH_SECRET?: string;
  [key: string]: string | undefined;
}

export function privyConfigured(env: PrivyEnvironment = process.env): boolean {
  return Boolean(env.PRIVY_APP_ID && env.PRIVY_APP_SECRET);
}

/**
 * The server-only key used to sign Sentry's Privy session cookie.
 *
 * The dedicated Privy app secret is used when Better Auth's secret is absent;
 * an empty HMAC key would make session cookies forgeable.
 */
export function privySessionSecret(env: PrivyEnvironment = process.env): string {
  return env.BETTER_AUTH_SECRET || env.PRIVY_APP_SECRET || "";
}

export interface PrivyIdentity {
  userId: string;
  email?: string;
}

/** The minimal verifier surface, so tests can supply a deterministic double. */
export interface PrivyVerifier {
  verifyAccessToken(input: { access_token: string }): Promise<{ user_id?: string; userId?: string; sub?: string; session_id?: string }>;
  getUser?(input: { id: string }): Promise<{ id: string; linked_accounts?: Array<{ type: string; address?: string }> } | null>;
}

type JwtPayload = { sub?: string; sid?: string; exp?: number; iat?: number };

/** Decodes (never trusts) the JWT payload so the user id can be read after verification. */
function decodePayload(token: string): JwtPayload | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const json = Buffer.from(parts[1].replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
    const parsed = JSON.parse(json) as JwtPayload;
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Verifies a Privy access token and resolves the identity it carries.
 *
 * Returns null for any invalid, expired or unverifiable token; the caller
 * must treat null as "not authenticated".
 */
export async function verifyPrivyAccessToken(verifier: PrivyVerifier, token: string, now: number = Date.now()): Promise<PrivyIdentity | null> {
  if (!token || token.split(".").length !== 3) return null;
  const payload = decodePayload(token);
  if (payload?.exp && payload.exp * 1000 <= now) return null;
  try {
    const claims = await verifier.verifyAccessToken({ access_token: token });
    const userId = claims.user_id ?? claims.userId ?? claims.sub ?? payload?.sub;
    if (!userId) return null;
    let email: string | undefined;
    if (verifier.getUser) {
      const user = await verifier.getUser({ id: userId }).catch(() => null);
      email = user?.linked_accounts?.find((account) => account.type === "email")?.address;
    }
    return { userId, email };
  } catch {
    return null;
  }
}

function sign(value: string, secret: string): string {
  return createHmac("sha256", secret).update(value).digest("base64url");
}

/** Creates the signed session value: `v1.<payload>.<hmac>`; never a raw token. */
export function createPrivySessionValue(identity: PrivyIdentity, secret: string, ttlMs = 1000 * 60 * 60 * 24 * 30, now: number = Date.now()): string {
  const payload = Buffer.from(JSON.stringify({ u: identity.userId, e: identity.email, x: now + ttlMs, i: now })).toString("base64url");
  return `v1.${payload}.${sign(payload, secret)}`;
}

/** Reads and verifies the signed session value; returns null on tamper or expiry. */
export function readPrivySessionValue(value: string | undefined, secret: string, now: number = Date.now()): PrivyIdentity | null {
  if (!value) return null;
  const [version, payload, signature] = value.split(".");
  if (version !== "v1" || !payload || !signature) return null;
  const expected = sign(payload, secret);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { u?: string; e?: string; x?: number };
    if (!parsed.u || typeof parsed.x !== "number" || parsed.x <= now) return null;
    return { userId: parsed.u, email: parsed.e };
  } catch {
    return null;
  }
}

/** The Set-Cookie header for the signed session value. */
export function privySessionCookie(identity: PrivyIdentity, secret: string, secure: boolean, maxAgeSeconds = 60 * 60 * 24 * 30): string {
  const value = createPrivySessionValue(identity, secret, maxAgeSeconds * 1000);
  return `${PRIVY_SESSION_COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${secure ? "; Secure" : ""}`;
}

export function clearedPrivySessionCookie(secure: boolean): string {
  return `${PRIVY_SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure ? "; Secure" : ""}`;
}

export function cookieValue(request: Request, name: string): string | undefined {
  const header = request.headers.get("cookie");
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return undefined;
}
