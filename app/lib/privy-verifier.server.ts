import { PrivyClient } from "@privy-io/node";
import type { PrivyVerifier } from "./privy.server";

/**
 * The real Privy verifier, constructed only when credentials exist.
 *
 * `@privy-io/node` verifies the ES256 access token against the app's public
 * verification key. Construction is lazy so a local or test environment
 * without Privy credentials never touches the network.
 */
let cached: PrivyVerifier | null | undefined;

export function privyVerifier(): PrivyVerifier | null {
  if (cached !== undefined) return cached;
  const appID = process.env.PRIVY_APP_ID;
  const appSecret = process.env.PRIVY_APP_SECRET;
  if (!appID || !appSecret) {
    cached = null;
    return cached;
  }
  const client = new PrivyClient({ appId: appID, appSecret });
  cached = {
    async verifyAccessToken({ access_token }) {
      const claims = await client.utils().auth().verifyAccessToken(access_token);
      return { user_id: claims.user_id, session_id: claims.session_id };
    },
  };
  return cached;
}
