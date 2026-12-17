import type { Route } from "./+types/api.auth.session";
import { resolveAccountSession } from "~/lib/auth-session";
import { getSession } from "~/lib/auth.server";
import { cookieValue, PRIVY_SESSION_COOKIE, privyConfigured, privySessionSecret, readPrivySessionValue } from "~/lib/privy.server";

export async function loader({ request }: Route.LoaderArgs) {
  const state = await resolveAccountSession(request, {
    readPrivy: () => {
      if (!privyConfigured()) return null;
      return readPrivySessionValue(
        cookieValue(request, PRIVY_SESSION_COOKIE),
        privySessionSecret(),
      );
    },
    readBetterAuth: () => getSession(request),
  });
  return Response.json(state, {
    headers: { "cache-control": "no-store" },
  });
}
