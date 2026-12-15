import { useRouteLoaderData } from "react-router";

export type LegalConfiguration = {
  OPERATOR_LEGAL_NAME?: string;
  PRIVACY_CONTACT_EMAIL?: string;
  OPERATOR_LEGAL_ADDRESS?: string;
};

export type PublishedLegalConfiguration = {
  legalName: string;
  privacyContactEmail: string;
  legalAddress: string;
};

export function legalLinksConfiguration(configuration: LegalConfiguration): PublishedLegalConfiguration | null {
  const legalName = configuration.OPERATOR_LEGAL_NAME?.trim();
  const privacyContactEmail = configuration.PRIVACY_CONTACT_EMAIL?.trim();
  const legalAddress = configuration.OPERATOR_LEGAL_ADDRESS?.trim();
  if (!legalName || !privacyContactEmail || !legalAddress) return null;
  return { legalName, privacyContactEmail, legalAddress };
}

/**
 * Footer links for published legal documents.
 *
 * The caller must provide operator configuration loaded on the server. When
 * any required publication fact is absent, this renders no links at all.
 */
export function LegalLinks({ configuration }: { configuration?: LegalConfiguration }) {
  const rootData = useRouteLoaderData<{ legalConfiguration?: LegalConfiguration }>("root");
  const effectiveConfiguration = configuration ?? rootData?.legalConfiguration ?? {};
  if (!legalLinksConfiguration(effectiveConfiguration)) return null;

  return <nav aria-label="Legal">
    <a href="/privacy">Privacy</a>
    <a href="/terms">Terms</a>
  </nav>;
}
