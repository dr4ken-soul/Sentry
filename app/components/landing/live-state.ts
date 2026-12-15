import { resolveCentaurAccess } from "../../lib/centaur-access";
import { samplePolicy } from "../../lib/policy";
import type { Policy } from "../../lib/types";

export type LiveCentaurEnvironment = {
  CENTAUR_API_KEY?: string;
  CENTAUR_LIVE_ENABLED?: string;
  CENTAUR_ACCESS_TERMS_CONFIRMED?: string;
  OPERATOR_LEGAL_NAME?: string;
  PRIVACY_CONTACT_EMAIL?: string;
  OPERATOR_LEGAL_ADDRESS?: string;
};

export type LiveCentaurState = {
  available: boolean;
  status: "available" | "unavailable";
  fallback?: "ALLOW" | "HOLD" | "BLOCK";
  missing: string[];
  verdict?: "ALLOW" | "HOLD" | "BLOCK";
};

/**
 * Derives the live Centaur branch from server configuration only. A live
 * verdict is deliberately absent here: configuration can enable the branch,
 * but only a real live assessment can produce a verdict.
 *
 * The fallback comes from the server-resolved policy. Pass `null` when that
 * policy cannot be resolved so the UI can report the unresolved state rather
 * than inventing a fallback.
 */
export function deriveLiveCentaurState(
  env: LiveCentaurEnvironment,
  policy: Pick<Policy, "evidenceFallback"> | null = samplePolicy,
): LiveCentaurState {
  const access = resolveCentaurAccess(env);
  return {
    available: access.allowed,
    status: access.allowed ? "available" : "unavailable",
    fallback: policy?.evidenceFallback,
    missing: access.missing,
  };
}
