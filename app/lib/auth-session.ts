export type AccountProvider = "privy" | "better-auth";

export type AccountSessionState =
  | { authenticated: false; provider: null }
  | { authenticated: true; provider: AccountProvider };

export type AccountSessionReaders = {
  readPrivy: () => { userId: string } | null;
  readBetterAuth: () => Promise<{ user: { id: string } } | null>;
};

/**
 * Resolves the browser's account state from the server-owned session only.
 * The response deliberately omits owner ids and email addresses.
 */
export async function resolveAccountSession(
  _request: Request,
  readers: AccountSessionReaders,
): Promise<AccountSessionState> {
  const privy = readers.readPrivy();
  if (privy) return { authenticated: true, provider: "privy" };
  const betterAuth = await readers.readBetterAuth();
  if (betterAuth?.user?.id) return { authenticated: true, provider: "better-auth" };
  return { authenticated: false, provider: null };
}
