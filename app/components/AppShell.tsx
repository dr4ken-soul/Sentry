import { Link, NavLink, Outlet, useLocation, useRouteLoaderData } from "react-router";
import { useEffect, useRef } from "react";
import { LegalLinks } from "./LegalLinks";
import { PrivyRoot } from "./PrivyRoot";
import { AccountStatus } from "./AccountStatus";

const links = [
  ["/check", "Check"],
  ["/runs", "Runs"],
  ["/policies", "Policies"],
  ["/sources", "Sources"],
  ["/integrate", "Integrate"],
] as const;

export function focusTargetForNavigation(previousPath: string, nextLocation: string): string {
  if (previousPath !== nextLocation.split("?")[0]) return "#main h1";
  const query = new URLSearchParams(nextLocation.split("?")[1] ?? "");
  if (nextLocation.startsWith("/runs?") && query.has("run")) return "#main [aria-label='Run detail'] h2";
  if (nextLocation.startsWith("/sources?") && query.has("source")) return "#main [aria-label='Source detail'] h2";
  return "#main h1";
}

export function AppShell() {
  const location = useLocation();
  const previousPath = useRef(location.pathname);
  const rootData = useRouteLoaderData<{ privyAppId?: string }>("root");

  useEffect(() => {
    const target = focusTargetForNavigation(previousPath.current, `${location.pathname}${location.search}`);
    previousPath.current = location.pathname;
    const active = document.activeElement;
    if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement || active instanceof HTMLSelectElement) return;
    const frame = window.requestAnimationFrame(() => {
      const heading = target === "#main h1"
        ? document.querySelector<HTMLElement>("#main h1")
        : document.querySelector<HTMLElement>(target);
      if (!heading) return;
      heading.setAttribute("tabindex", "-1");
      heading.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [location.pathname, location.search]);

  return (
    <div className="shell">
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <header className="rail">
        <div className="rail-inner">
          <Link to="/" className="brand" aria-label="Sentry home">
            <img src="/assets/sentry-logo.png" alt="" />
          </Link>
          <nav className="nav" aria-label="Primary">
            {links.map(([to, label]) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) => (isActive ? "active" : undefined)}
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <AccountStatus />
        </div>
      </header>
      <main id="main">
        <PrivyRoot appId={rootData?.privyAppId}>
          <div className="route-content" key={location.pathname}>
            <Outlet />
          </div>
        </PrivyRoot>
      </main>
      <footer className="footer">
        <div className="footer-inner">
          <Link to="/" aria-label="Sentry home">
            <img src="/assets/sentry-logo.png" width="30" height="30" alt="" />
          </Link>
          <nav aria-label="Footer">
            {links.map(([to, label]) => (
              <Link key={to} to={to}>
                {label}
              </Link>
            ))}
          </nav>
          <LegalLinks />
          <Link to="/check" className="btn secondary">
            Try the demo
          </Link>
        </div>
        <p className="footer-disclosure">
          Sentry provides informational, advisory assessments only. It is not
          investment advice and does not guarantee safety, suitability, accuracy,
          or outcomes. Sentry does not place, route, or execute orders and does
          not hold funds or assets. Assessments depend on the submitted
          information, configured policy, available source data, and its
          freshness; results may be incomplete, delayed, or unavailable. The
          calling agent/operator independently decides whether to act and remains
          responsible for its decisions.
        </p>
      </footer>
    </div>
  );
}
