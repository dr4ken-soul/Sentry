/**
 * The provenance a completed run may carry.
 *
 * Every field is optional: a run may have been stored before evidence was
 * available, and the component must render that honestly rather than crash.
 */
export type TypedEvidenceReference = {
  kind: "event" | "message" | "position" | "trade_view";
  id: string;
  timestamp?: string;
  timestampSemantics: "event_time" | "source_post_time" | "position_open_time" | "none";
};

export type RunResult = {
  evidence?: Array<{ sourceType: string; sourceId?: string; url?: string; attribution?: string; sourceAt?: string }>;
  typedReferences?: TypedEvidenceReference[];
  explanation?: { status: "not_requested" | "available" | "unavailable"; text?: string };
  pairRegistry?: { version: string; source: "sample fixture" | "Sentry approved registry"; reviewedAt: string };
  freshness?: { state?: string; ageSeconds?: number; fallbackApplied?: string };
};

/** Renders the evidence and provenance stored with a completed run. */
export function RunEvidence({ result, runId, pair }: { result: RunResult; runId?: string; pair?: string }) {
  const evidence = result.evidence ?? [];
  const explanation = result.explanation?.status === "available" && result.explanation.text
    ? result.explanation.text
    : result.explanation?.status === "not_requested"
      ? "Explanation not requested"
      : "Explanation unavailable";

  return <div className="evidence-stack">
    <section className="panel">
      <h3>Evidence</h3>
      {evidence.length ? evidence.map((item, index) => <div key={`${item.sourceId ?? "source"}-${index}`}>
        <p><strong>{item.attribution ?? item.sourceType}</strong>{item.sourceId && <span className="mono"> · {item.sourceId}</span>}</p>
        {item.url && <p><a href={item.url} target="_blank" rel="noreferrer">Original source</a></p>}
        {item.sourceAt && <p className="mono">Source time: {item.sourceAt}</p>}
        {runId && item.sourceId && <p><a
          href={`/sources?source=${encodeURIComponent(item.sourceId)}&run=${encodeURIComponent(runId)}${pair ? `&pair=${encodeURIComponent(pair)}` : ""}`}
        >Open evidence ledger</a></p>}
      </div>) : <p>No permitted evidence was stored.</p>}
      {result.typedReferences?.length ? <div aria-label="Typed evidence references">
        <h4>Typed evidence references</h4>
        <ul className="rule-summary">{result.typedReferences.map((reference, index) => <li key={`${reference.kind}-${reference.id}-${index}`}>
          <span className="mono">{reference.kind} · {reference.id}</span>
          {reference.timestamp && <span> · {reference.timestamp}</span>}
          <span> · {reference.timestampSemantics}</span>
        </li>)}</ul>
      </div> : null}
    </section>
    <section className="panel">
      <h3>Pair registry</h3>
      {result.pairRegistry
        ? <>
            <p className="mono">{result.pairRegistry.version} · {result.pairRegistry.source}</p>
            <p className="mono">Reviewed: {result.pairRegistry.reviewedAt}</p>
          </>
        : <p>Pair-registry provenance unavailable.</p>}
    </section>
    <section className="panel">
      <h3>Freshness</h3>
      {result.freshness
        ? <p><span className="mono">{result.freshness.state}</span>{result.freshness.ageSeconds != null && ` · ${result.freshness.ageSeconds}s`}{result.freshness.fallbackApplied && ` · fallback ${result.freshness.fallbackApplied}`}</p>
        : <p>Freshness unavailable.</p>}
    </section>
    <section className="panel">
      <h3>Explanation</h3>
      <p>{explanation}</p>
    </section>
  </div>;
}
