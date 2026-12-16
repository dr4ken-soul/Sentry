import { completeTermsConfiguration, resolveTermsPublication, type LegalConfiguration } from "~/components/LegalLinks";

/**
 * This module replaces the former working draft only after the loader proves
 * every publication fact is present. Before then it is not published and
 * cannot present an agreement.
 */

function configuration(): LegalConfiguration {
  return {
    OPERATOR_LEGAL_NAME: process.env.OPERATOR_LEGAL_NAME,
    OPERATOR_LEGAL_ADDRESS: process.env.OPERATOR_LEGAL_ADDRESS,
    PRIVACY_CONTACT_EMAIL: process.env.PRIVACY_CONTACT_EMAIL,
    LEGAL_PROCESSORS: process.env.LEGAL_PROCESSORS,
    LEGAL_TRANSFER_LOCATIONS: process.env.LEGAL_TRANSFER_LOCATIONS,
    LEGAL_EFFECTIVE_DATE: process.env.LEGAL_EFFECTIVE_DATE,
    TERMS_GOVERNING_LAW: process.env.TERMS_GOVERNING_LAW,
  };
}

export function loader(args: { request?: Request } = {}) {
  const request = args.request;
  const current = configuration();
  const publication = resolveTermsPublication(current);
  if (!publication.published) {
    return new Response("Terms not published", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }
  // On publication the loader returns DATA so the route renders the terms.
  // Returning a Response here would emit raw JSON instead of the document.
  return {
    facts: completeTermsConfiguration(current),
    requestUrl: request?.url,
  };
}

export default function Terms({ loaderData }: { loaderData: { facts: ReturnType<typeof completeTermsConfiguration> } }) {
  const facts = loaderData.facts;
  if (!facts) return null;
  return <div className="container">
    <div className="page-head">
      <span className="tag">PUBLISHED TERMS</span>
      <h1>Advisory service terms</h1>
      <p>Effective date: <span className="mono">{facts.effectiveDate}</span></p>
    </div>
    <section className="panel">
      <h2>Operator legal name, address, and contact</h2>
      <p>These terms are provided by {facts.legalName}, at {facts.legalAddress}. Privacy questions may be sent to {facts.privacyContactEmail}.</p>
      <h2>Advisory boundary</h2>
      <p>Sentry provides informational, advisory assessments only. It is not investment advice and does not guarantee safety, suitability, accuracy, or outcomes. Sentry does not place, route, or execute orders and does not hold funds or assets. Assessments depend on submitted information, configured policy, available source data, and freshness. The calling agent or operator independently decides whether to act.</p>
      <h2>Governing law</h2>
      <p>{facts.governingLaw}</p>
      <h2>Privacy and data handling</h2>
      <p>The published privacy notice states the operator's identity, contact details, processors, international transfer locations, and effective date.</p>
    </section>
  </div>;
}
