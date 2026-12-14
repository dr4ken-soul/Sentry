import { useEffect, useState } from "react";
import { readSessionRuns, removeSessionRun, type SessionRun } from "~/lib/session-runs";
import { GoogleSignIn } from "~/components/GoogleSignIn";

type Run = { id: string; createdAt: string; result: { verdict: string; checks?: Array<{ checkId: string; outcome: string; reason: string }> }; intent?: { Symbol?: string }; policyVersion?: number; fallbackApplied?: string };

const toRun = (sessionRun: SessionRun): Run => ({
  id: sessionRun.id,
  createdAt: sessionRun.createdAt,
  result: { verdict: sessionRun.verdict, checks: sessionRun.checks },
  intent: sessionRun.symbol ? { Symbol: sessionRun.symbol } : undefined,
});

export default function Runs() {
  const [runs, setRuns] = useState<Run[]>([]);
  const [sessionRuns, setSessionRuns] = useState<Run[]>([]);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [selected, setSelected] = useState<Run | null>(null);

  function loadSession() {
    setSessionRuns(readSessionRuns().map(toRun));
  }

  async function load() {
    loadSession();
    try {
      const r = await fetch("/api/runs");
      if (r.status === 401) {
        setError("Sign in with Google to view saved runs. Anonymous assessments below stay in this browser session only.");
        return;
      }
      if (!r.ok) throw new Error("Could not load runs");
      const d = await r.json();
      setRuns(d.runs);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load runs");
    }
  }

  useEffect(() => { void load(); }, []);

  async function del(id: string) {
    if (!confirm("Delete this run?")) return;
    const sessionOnly = sessionRuns.some(run => run.id === id);
    if (sessionOnly) {
      removeSessionRun(id);
      if (selected?.id === id) setSelected(null);
      setError("");
      loadSession();
      return;
    }
    const r = await fetch(`/api/runs/${id}`, { method: "DELETE" });
    if (!r.ok) {
      const d = await r.json().catch(() => ({}));
      setError(d.error ?? "Could not delete run");
      return;
    }
    if (selected?.id === id) setSelected(null);
    setError("");
    await load();
  }

  const all = [...sessionRuns, ...runs];
  const visible = all.filter(r => (filter === "ALL" || r.result.verdict === filter) && (!query || `${r.id} ${r.intent?.Symbol ?? ""} ${r.result.verdict}`.toLowerCase().includes(query.toLowerCase())));

  return <div className="container">
    <div className="page-head"><span className="tag">SESSION ONLY</span><h1>Run Ledger</h1><p>Anonymous assessments remain visible for the current browser session only. Account history is owner-scoped and persists until deletion.</p></div>
    {error && <div className="notice" role="status">{error} <GoogleSignIn callbackPath="/runs" /></div>}
    <div className="workbench">
      <section className="panel">
        <h2>Saved runs</h2>
        <div className="form-grid">
          <div className="field"><label htmlFor="run-search">Search</label><input id="run-search" value={query} onChange={e => setQuery(e.target.value)} /></div>
          <div className="field"><label htmlFor="run-filter">Verdict</label><select id="run-filter" value={filter} onChange={e => setFilter(e.target.value)}><option>ALL</option><option>ALLOW</option><option>HOLD</option><option>BLOCK</option></select></div>
        </div>
        <button className="btn secondary" onClick={load}>Refresh</button>
        <div className="row-list">
          {visible.map(r => <div className="row-item" key={r.id}>
            <button className="btn secondary" onClick={() => setSelected(r)}><span className="mono">{r.createdAt} · {r.result.verdict} · {r.intent?.Symbol ?? "—"}</span></button>
            <button className="btn secondary" onClick={() => del(r.id)}>Delete</button>
          </div>)}
        </div>
        {!visible.length && !error && <p>No matching runs.</p>}
        {sessionRuns.length > 0 && <p className="notice">Anonymous assessments in this browser session: {sessionRuns.length}. They are never sent to the server and disappear when the session ends.</p>}
      </section>
      <section className="panel"><h2>Run detail</h2>{selected ? <>
        <p className="mono">{selected.id}</p>
        <p>Policy version: {selected.policyVersion ?? "—"} · fallback: {selected.fallbackApplied ?? "none"}</p>
        <div className="row-list">{selected.result.checks?.map(c => <div className="row-item" key={c.checkId}><span>{c.checkId}</span><strong>{c.outcome}</strong></div>)}</div>
      </> : <p>Select a run to inspect its checks and provenance.</p>}</section>
    </div>
  </div>;
}
