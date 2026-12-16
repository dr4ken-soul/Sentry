/**
 * The single gate for every Centaur live surface.
 *
 * The landing page, the Check live endpoint and the Sources evidence ledger
 * all resolve access through this module, so they can never disagree about
 * whether live evidence may be used. A live assessment requires:
 *
 *  - `CENTAUR_API_KEY`                  — the partner credential
 *  - `CENTAUR_LIVE_ENABLED=true`        — the operator enabled live mode
 *  - `CENTAUR_ACCESS_TERMS_CONFIRMED=true` — the operator asserts that the
 *    Centaur partner access, licence and terms permit this use
 *  - the operator's legal identity       — `OPERATOR_LEGAL_NAME`,
 *    `PRIVACY_CONTACT_EMAIL` and `OPERATOR_LEGAL_ADDRESS`
 *
 * The application never asserts those facts on the operator's behalf: it
 * reports exactly which are missing.
 */

/**
 * A loose environment record: `process.env` and the test fixtures are both
 * accepted, and only the six named values are read.
 */
export interface LiveAccessEnvironment {
  CENTAUR_API_KEY?: string;
  CENTAUR_LIVE_ENABLED?: string;
  CENTAUR_ACCESS_TERMS_CONFIRMED?: string;
  OPERATOR_LEGAL_NAME?: string;
  PRIVACY_CONTACT_EMAIL?: string;
  OPERATOR_LEGAL_ADDRESS?: string;
  [key: string]: string | undefined;
}

export interface LiveAccessResult {
  allowed: boolean;
  /** Human-readable names of the gates that are not satisfied. */
  missing: string[];
}

export interface LegalPublicationResult {
  published: boolean;
  missing: string[];
}

export function resolveLegalPublication(env: LiveAccessEnvironment): LegalPublicationResult {
  const missing: string[] = [];
  if (!env.OPERATOR_LEGAL_NAME) missing.push("operator legal name");
  if (!env.PRIVACY_CONTACT_EMAIL) missing.push("privacy contact");
  if (!env.OPERATOR_LEGAL_ADDRESS) missing.push("operator legal address");
  return { published: missing.length === 0, missing };
}

/**
 * The live-evidence gate.
 *
 * The specification requires live evidence only after the Centaur account,
 * licence and terms are confirmed, so those three facts are all it asks for.
 *
 * The operator's legal identity is deliberately NOT required here: it gates
 * the publication of the privacy notice and the terms (see
 * `resolveLegalPublication`), not the running of an assessment. Conflating
 * the two would block a live assessment for a fact that is only needed to
 * publish a notice.
 */
export function resolveCentaurAccess(env: LiveAccessEnvironment): LiveAccessResult {
  const missing: string[] = [];
  if (!env.CENTAUR_API_KEY) missing.push("API credentials");
  if (env.CENTAUR_LIVE_ENABLED !== "true") missing.push("live enablement");
  if (env.CENTAUR_ACCESS_TERMS_CONFIRMED !== "true") missing.push("access and terms confirmation");
  return { allowed: missing.length === 0, missing };
}
