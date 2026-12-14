import { useLoaderData } from "react-router";
import type { Route } from "./+types/sources";
import { resolveCentaurEvidence } from "~/lib/centaur";
import { centaurStatusLabel, type LiveState } from "./sources-view";

/**
 * The Sources page reports the **real** provider state.
 *
 * It performs one bounded, server-side Centaur read and renders the truthful
 * outcome. No source text and no provider credential ever reaches the client:
 * only the state, the observation time and the count of attributed references.
 */
export async function loader(_: Route.LoaderArgs) {
  const liveEnabled = process.env.CENTAUR_LIVE_ENABLED === "true";
  if (!liveEnabled) {
    return { state: "unavailable" as LiveState, label: "Live evidence is unavailable — live mode is not enabled", observedAt: undefined, referenceCount: 0, liveEnabled };
  }
  try {
    const evidence = await resolveCentaurEvidence({
      apiKey: process.env.CENTAUR_API_KEY ?? "",
      liveEnabled: true,
    });
    return {
      state: evidence.state,
      label: centaurStatusLabel(evidence.state),
      observedAt: evidence.observedAt,
      referenceCount: evidence.references?.length ?? 0,
      liveEnabled,
    };
  } catch {
    return { state: "unavailable" as LiveState, label: centaurStatusLabel("unavailable"), observedAt: undefined, referenceCount: 0, liveEnabled };
  }
}

export default function Sources() {
  const { state, label, observedAt, referenceCount, liveEnabled } = useLoaderData<typeof loader>();
  return <div className="container">
    <div className="page-head"><span className="tag">EVIDENCE LEDGER</span><h1>Sources</h1><p>Permitted evidence is fetched on demand, sanitized, attributed, and never cached as durable source text.</p></div>
    <div className="workbench">
      <section className="panel">
        <span className={`tag ${state === "present" ? "" : "unavailable"}`}>LIVE CENTAUR</span>
        <h2>{label}</h2>
        <p>Live state is available, missing, unavailable, denied, rate-limited, partial, or incomplete. Permitted source references retain provider attribution and source time. No live source text is stored durably.</p>
        <ul className="rule-summary">
          <li>State: <span className="mono">{state}</span></li>
          <li>Attributed references: {referenceCount}</li>
          <li>Last observation: {observedAt ? <span className="mono">{observedAt}</span> : "—"}</li>
          <li>Live mode: {liveEnabled ? "enabled" : "disabled"}</li>
        </ul>
      </section>
      <section className="panel">
        <span className="tag">SAMPLE DATA</span>
        <h2>Synthetic sample evidence</h2>
        <p>The public demo uses one isolated Sentry-authored fixture, labeled SAMPLE DATA. It is never substituted into the LIVE CENTAUR path.</p>
      </section>
    </div>
  </div>;
}
