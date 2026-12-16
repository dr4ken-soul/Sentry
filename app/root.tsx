import { Links, Meta, Outlet, Scripts, ScrollRestoration } from "react-router";
import type { Route } from "./+types/root";
import stylesheet from "./styles/app.css?url";
import { resolveLegalPublication, resolvePrivacyPublication, resolveTermsPublication, type LegalConfiguration } from "./components/LegalLinks";
import { privyConfigured } from "./lib/privy.server";

export const links: Route.LinksFunction = () => [
  { rel: "stylesheet", href: stylesheet },
  { rel: "icon", href: "/assets/sentry-favicon.png", type: "image/png" },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><head><meta charSet="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><Meta /><Links /></head><body>{children}<ScrollRestoration /><Scripts /></body></html>;
}

/**
 * Exposes the same per-notice publication states used by the legal loaders.
 * Supplied values become public only as part of a complete published notice.
 */
export function loader() {
  const configuration: LegalConfiguration = {
    OPERATOR_LEGAL_NAME: process.env.OPERATOR_LEGAL_NAME,
    OPERATOR_LEGAL_ADDRESS: process.env.OPERATOR_LEGAL_ADDRESS,
    PRIVACY_CONTACT_EMAIL: process.env.PRIVACY_CONTACT_EMAIL,
    LEGAL_PROCESSORS: process.env.LEGAL_PROCESSORS,
    LEGAL_TRANSFER_LOCATIONS: process.env.LEGAL_TRANSFER_LOCATIONS,
    LEGAL_EFFECTIVE_DATE: process.env.LEGAL_EFFECTIVE_DATE,
    TERMS_GOVERNING_LAW: process.env.TERMS_GOVERNING_LAW,
  };
  const privacy = resolvePrivacyPublication(configuration);
  const terms = resolveTermsPublication(configuration);
  return {
    privyAppId: privyConfigured() ? process.env.PRIVY_APP_ID : undefined,
    legalPublication: {
      ...resolveLegalPublication(configuration),
      published: privacy.published && terms.published,
      privacy,
      terms,
    },
    // The raw legal values are NOT shipped to the browser. Only the
    // per-notice publication states are exposed; the values themselves are
    // rendered server-side inside a published notice.
  };
}

export default function App() { return <Outlet />; }
