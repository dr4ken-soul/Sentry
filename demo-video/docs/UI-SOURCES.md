# UI and evidence sources

| Asset | Source | Use | Status |
|---|---|---|---|
| `captures/01-landing.png` | Genuine local Sentry app running the unchanged source at localhost:3002 | Hook and product UI | Captured 2026-12-16 |
| `captures/05-integrate.png` | Genuine local Sentry app, unchanged source | Protocol Bench | Captured 2026-12-16 |
| `captures/06-runs.png` | Genuine local Sentry app, unchanged source | Run Ledger | Captured 2026-12-16 |
| `docs/sample-api-result.json` | Real `POST /api/checks/sample` against the unchanged local app | Exact checks, evidence and verdict | Captured 2026-12-16 |
| `public/sentry-logo.png` | Repository `assets/sentry-logo.png` | End-card symbol | Copied unchanged |
| `public/hero-image.jpg` | Repository `assets/hero-image.jpg` | Subtle landing atmosphere | Copied unchanged |

The local capture server used an unchanged copy of the repository with only the client Privy mount bypassed because the sandbox environment exposed a masked `[SENSITIVE]` app id that the Privy SDK rejected. Product rendering, routes, API and evaluation logic were unchanged. The public landing screenshot was obtained from the genuine running app.
