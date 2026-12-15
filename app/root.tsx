import { Links, Meta, Outlet, Scripts, ScrollRestoration } from "react-router";
import type { Route } from "./+types/root";
import stylesheet from "./styles/app.css?url";
import { resolveLegalPublication } from "./lib/centaur-access";

export const links: Route.LinksFunction = () => [
  { rel: "stylesheet", href: stylesheet },
  { rel: "icon", href: "/assets/sentry-favicon.png", type: "image/png" },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><head><meta charSet="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><Meta /><Links /></head><body>{children}<ScrollRestoration /><Scripts /></body></html>;
}

/**
 * Exposes whether the operator has supplied every legal fact the privacy
 * notice needs. Only the boolean state is sent to the client; the legal
 * values themselves are never shipped until the notice is published.
 */
export function loader() {
  const legal = resolveLegalPublication(process.env);
  // The legal facts are public once the notice is published, but they are
  // not shipped to the client before then.
  return {
    legalConfiguration: legal.published
      ? {
          OPERATOR_LEGAL_NAME: process.env.OPERATOR_LEGAL_NAME,
          PRIVACY_CONTACT_EMAIL: process.env.PRIVACY_CONTACT_EMAIL,
          OPERATOR_LEGAL_ADDRESS: process.env.OPERATOR_LEGAL_ADDRESS,
        }
      : {},
  };
}

export default function App() { return <Outlet />; }
