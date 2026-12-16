import { getSession } from "./auth.server";
import { cookieValue, PRIVY_SESSION_COOKIE, privyConfigured, privySessionSecret, readPrivySessionValue } from "./privy.server";

/**
 * The single place a request's owner is resolved.
 *
 * When Privy is configured, its signed first-party session cookie is read
 * first; otherwise (or when it is absent) the existing Better Auth session
 * is used, so both providers can coexist during the migration.
 */
export async function ownerIdFromSession(request: Request): Promise<string | null> {
  if (privyConfigured()) {
    const identity = readPrivySessionValue(cookieValue(request, PRIVY_SESSION_COOKIE), privySessionSecret());
    if (identity) return identity.userId;
  }
  const session = await getSession(request);
  return session?.user.id ?? null;
}
