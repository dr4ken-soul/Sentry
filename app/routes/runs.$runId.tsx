import type { Route } from "./+types/runs.$runId";
import { Link, useLoaderData } from "react-router";
import { readSessionRuns, type SessionRun } from "~/lib/session-runs";
import { RunEvidence } from "~/components/RunEvidence";
import { repository } from "~/lib/persistence";
import { ownerIdFromSession } from "~/lib/session.server";

export type RunDetailModel = {
  id: string;
  createdAt: string;
  result: {
    verdict: string;
    checks?: Array<{ checkId: string; outcome: string; reason: string }>;
    evidence?: Array<{ sourceType: string; sourceId?: string; url?: string; attribution?: string; sourceAt?: string }>;
    explanation?: { status: "not_requested" | "available" | "unavailable"; text?: string };
    pairRegistry?: { version: string; source: "sample fixture" | "Sentry approved registry"; reviewedAt: string };
    freshness?: { state?: string; ageSeconds?: number; fallbackApplied?: string };
  };
  intent?: { Symbol?: string };
  policyVersion?: number;
  fallbackApplied?: string;
};

export function toDetailModel(sessionRun: SessionRun): RunDetailModel {
  return {
    id: sessionRun.id,
    createdAt: sessionRun.createdAt,
    result: {
      verdict: sessionRun.verdict,
      checks: sessionRun.checks,
      evidence: sessionRun.evidence,
      explanation: sessionRun.explanation,
      pairRegistry: sessionRun.pairRegistry,
      freshness: sessionRun.freshness,
    },
    intent: sessionRun.symbol ? { Symbol: sessionRun.symbol } : undefined,
  };
}

export function toStoredDetailModel(run: Awaited<ReturnType<typeof repository.getRun>>): RunDetailModel {
  if (!run) throw new Error("Stored run not found");
  return {
    id: run.id,
    createdAt: run.createdAt,
    result: {
      verdict: run.result.verdict,
      checks: run.result.checks,
      evidence: run.result.evidence,
      explanation: run.result.explanation,
      pairRegistry: run.result.pairRegistry,
      freshness: run.result.freshness,
    },
    intent: run.intent ? { Symbol: run.intent.Symbol } : undefined,
    policyVersion: run.policyVersion,
    fallbackApplied: run.fallbackApplied,
  };
}

/**
 * The detail body of a single run.
 *
 * The back control returns to the list with the filters that produced the
 * list, so the operator does not lose their place.
 */
export function RunDetailView({ run, listSearch }: { run: RunDetailModel; listSearch?: string }) {
  const listHref = listSearch ? `/runs?${listSearch}` : "/runs";
  return (
    <section className="panel" aria-labelledby="run-detail-heading">
      <h2 id="run-detail-heading">Run detail</h2>
      <p className="mono">{run.id}</p>
      <p>Created {run.createdAt}</p>
      {run.intent?.Symbol ? <p>Pair <span className="mono">{run.intent.Symbol}</span></p> : null}
      {run.policyVersion !== undefined ? <p>Policy version: {run.policyVersion}</p> : null}
      <p>Verdict <span className="mono">{run.result.verdict}</span></p>

      {run.result.checks?.length ? (
        <div className="table-scroll"><table className="checks">
          <thead><tr><th>Rule</th><th>Outcome</th><th>Reason</th></tr></thead>
          <tbody>
            {run.result.checks.map(check => (
              <tr key={check.checkId}>
                <td className="mono">{check.checkId}</td>
                <td>{check.outcome}</td>
                <td>{check.reason}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      ) : <p>No check outcomes were retained with this run.</p>}

      {run.result.evidence || run.result.pairRegistry || run.result.explanation || run.result.freshness
        ? <RunEvidence result={run.result} runId={run.id} />
        : <p>No evidence references were retained with this run.</p>}

      <p><Link to={listHref}>Back to list</Link></p>
    </section>
  );
}

export async function loader({ params, request }: Route.LoaderArgs) {
  const id = params.runId;
  if (!id) throw new Response("Run not found", { status: 404 });
  const sessionRun = readSessionRuns().find(entry => entry.id === id);
  const url = new URL(request.url);
  const listSearch = url.searchParams.get("list") ?? "";
  if (sessionRun) return { run: toDetailModel(sessionRun), listSearch };
  const owner = await ownerIdFromSession(request);
  if (!owner) throw new Response("Run not found", { status: 404 });
  const stored = await repository.getRun(owner, id);
  if (!stored) throw new Response("Run not found", { status: 404 });
  return { run: toStoredDetailModel(stored), listSearch };
}

export default function RunDetail() {
  const { run, listSearch } = useLoaderData<typeof loader>();
  return <div className="container">
    <div className="page-head">
      <span className="tag">RUN DETAIL</span>
      <h1>Saved run</h1>
      <p>Inspect the retained decision, rule outcomes, evidence and provenance for this run.</p>
    </div>
    <RunDetailView run={run as RunDetailModel} listSearch={listSearch} />
  </div>;
}
