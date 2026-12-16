import { completePrivacyConfiguration, resolvePrivacyPublication, type LegalConfiguration } from "~/components/LegalLinks";

/**
 * This module replaces the former working draft only after the loader proves
 * every publication fact is present. Before then it is not published.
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
  const publication = resolvePrivacyPublication(current);
  if (!publication.published) {
    return new Response("Privacy notice not published", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }
  // On publication the loader returns DATA so the route renders the notice.
  // Returning a Response here would emit raw JSON instead of the notice.
  return {
    facts: completePrivacyConfiguration(current),
    requestUrl: request?.url,
  };
}

export default function Privacy({ loaderData }: { loaderData: { facts: ReturnType<typeof completePrivacyConfiguration> } }) {
  const facts = loaderData.facts;
  if (!facts) return null;
  return <div className="container">
    <div className="page-head">
      <span className="tag">PUBLISHED PRIVACY NOTICE</span>
      <h1>Privacy notice</h1>
      <p>Effective date: <span className="mono">{facts.effectiveDate}</span></p>
    </div>
    <section className="panel">
      <h2>Operator</h2>
      <p>Legal name: {facts.legalName}</p>
      <p>Address: {facts.legalAddress}</p>
      <h2>Privacy contact</h2>
      <p>Email: <a href={`mailto:${facts.privacyContactEmail}`}>{facts.privacyContactEmail}</a></p>
      <h2>Processors</h2>
      <p>{facts.processors}</p>
      <h2>Transfer locations and international transfers</h2>
      <p>{facts.transferLocations}</p>
      <h2>Data boundary</h2>
      <p>Sample input is processed for an assessment and may remain in the current browser session, but is not saved to account history or sent to Centaur, Gemini, or another external AI provider in sample mode.</p>
      <p>Account and integration features use Privy authentication (Google or email) and an account-specific agent credential. Source text is never retained as durable evidence.</p>
    </section>
  </div>;
}
