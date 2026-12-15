import { Link, NavLink, Outlet, useLocation } from "react-router";
import { useEffect } from "react";
import { LegalLinks } from "./LegalLinks";

const links = [
  ["/check", "Check"],
  ["/runs", "Runs"],
  ["/policies", "Policies"],
  ["/sources", "Sources"],
  ["/integrate", "Integrate"],
] as const;


export function AppShell() {
  const location = useLocation();

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const heading = document.querySelector<HTMLElement>("#main h1");
      if (!heading) return;
      heading.setAttribute("tabindex", "-1");
      heading.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [location.pathname]);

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
        </div>
      </header>
      <main id="main">
        <div className="route-content" key={location.pathname}>
          <Outlet />
        </div>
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
