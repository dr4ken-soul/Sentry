import { useRouteLoaderData } from "react-router";

export type LegalConfiguration = {
  OPERATOR_LEGAL_NAME?: string;
  PRIVACY_CONTACT_EMAIL?: string;
  OPERATOR_LEGAL_ADDRESS?: string;
  LEGAL_PROCESSORS?: string;
  LEGAL_TRANSFER_LOCATIONS?: string;
  LEGAL_EFFECTIVE_DATE?: string;
  TERMS_GOVERNING_LAW?: string;
};

export type PublishedLegalConfiguration = {
  legalName: string;
  privacyContactEmail: string;
  legalAddress: string;
};

export type CompletePrivacyConfiguration = PublishedLegalConfiguration & {
  processors: string;
  transferLocations: string;
  effectiveDate: string;
};

export type CompleteTermsConfiguration = PublishedLegalConfiguration & {
  effectiveDate: string;
  governingLaw: string;
};

export type LegalPublicationResult = {
  published: boolean;
  missing: string[];
};

const privacyFacts: Array<{ key: keyof LegalConfiguration; label: string }> = [
  { key: "OPERATOR_LEGAL_NAME", label: "operator legal name" },
  { key: "OPERATOR_LEGAL_ADDRESS", label: "operator legal address" },
  { key: "PRIVACY_CONTACT_EMAIL", label: "privacy contact" },
  { key: "LEGAL_PROCESSORS", label: "processors" },
  { key: "LEGAL_TRANSFER_LOCATIONS", label: "transfer locations" },
  { key: "LEGAL_EFFECTIVE_DATE", label: "effective date" },
];

const termsFacts: Array<{ key: keyof LegalConfiguration; label: string }> = [
  { key: "OPERATOR_LEGAL_NAME", label: "operator legal name" },
  { key: "OPERATOR_LEGAL_ADDRESS", label: "operator legal address" },
  { key: "PRIVACY_CONTACT_EMAIL", label: "contact" },
  { key: "LEGAL_EFFECTIVE_DATE", label: "effective date" },
  { key: "TERMS_GOVERNING_LAW", label: "governing law" },
];

function resolveFacts(configuration: LegalConfiguration, facts: Array<{ key: keyof LegalConfiguration; label: string }>): LegalPublicationResult {
  const missing = facts
    .filter(({ key }) => !configuration[key]?.trim())
    .map(({ label }) => label);
  return { published: missing.length === 0, missing };
}

export function resolveLegalPublication(configuration: LegalConfiguration): LegalPublicationResult {
  const missing = [...new Set([
    ...resolveFacts(configuration, privacyFacts).missing,
    ...resolveFacts(configuration, termsFacts).missing,
  ])];
  return { published: missing.length === 0, missing };
}

export function resolvePrivacyPublication(configuration: LegalConfiguration): LegalPublicationResult {
  return resolveFacts(configuration, privacyFacts);
}

export function resolveTermsPublication(configuration: LegalConfiguration): LegalPublicationResult {
  return resolveFacts(configuration, termsFacts);
}

/** Returns the operator identity used by the footer when those facts exist. */
export function legalLinksConfiguration(configuration: LegalConfiguration): PublishedLegalConfiguration | null {
  const legalName = configuration.OPERATOR_LEGAL_NAME?.trim();
  const privacyContactEmail = configuration.PRIVACY_CONTACT_EMAIL?.trim();
  const legalAddress = configuration.OPERATOR_LEGAL_ADDRESS?.trim();
  if (!legalName || !privacyContactEmail || !legalAddress) return null;
  return { legalName, privacyContactEmail, legalAddress };
}

export function completePrivacyConfiguration(configuration: LegalConfiguration): CompletePrivacyConfiguration | null {
  const identity = legalLinksConfiguration(configuration);
  if (!identity || !resolvePrivacyPublication(configuration).published) return null;
  return {
    ...identity,
    processors: configuration.LEGAL_PROCESSORS!.trim(),
    transferLocations: configuration.LEGAL_TRANSFER_LOCATIONS!.trim(),
    effectiveDate: configuration.LEGAL_EFFECTIVE_DATE!.trim(),
  };
}

export function completeTermsConfiguration(configuration: LegalConfiguration): CompleteTermsConfiguration | null {
  const identity = legalLinksConfiguration(configuration);
  if (!identity || !resolveTermsPublication(configuration).published) return null;
  return {
    ...identity,
    effectiveDate: configuration.LEGAL_EFFECTIVE_DATE!.trim(),
    governingLaw: configuration.TERMS_GOVERNING_LAW!.trim(),
  };
}

/**
 * Footer links for published legal documents. Each link appears only when its
 * own server-verified publication configuration is complete.
 */
export function LegalLinks({ configuration }: { configuration?: LegalConfiguration }) {
  // The root loader exposes only the per-notice publication STATES, never the
  // legal values themselves, so a partly supplied configuration is not leaked
  // to the browser. An explicit configuration argument is still accepted for
  // server-rendered use.
  const rootData = useRouteLoaderData<{
    legalPublication?: {
      privacy?: { published?: boolean };
      terms?: { published?: boolean };
    };
  }>("root");
  const privacyPublished = configuration
    ? completePrivacyConfiguration(configuration) !== null
    : rootData?.legalPublication?.privacy?.published === true;
  const termsPublished = configuration
    ? completeTermsConfiguration(configuration) !== null
    : rootData?.legalPublication?.terms?.published === true;
  if (!privacyPublished && !termsPublished) return null;

  return <nav aria-label="Legal">
    {privacyPublished && <a href="/privacy">Privacy</a>}
    {termsPublished && <a href="/terms">Terms</a>}
  </nav>;
}
