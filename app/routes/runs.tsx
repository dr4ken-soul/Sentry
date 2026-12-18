import { RunEvidence } from "~/components/RunEvidence";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { readSessionRuns, removeSessionRun, type SessionRun } from "~/lib/session-runs";
import { GoogleSignIn } from "~/components/GoogleSignIn";

type Run = {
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

const SCROLL_KEY = "sentry:runs:list-scroll";

const toRun = (sessionRun: SessionRun): Run => ({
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
});

function useMobile(): boolean {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const update = () => setMobile(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return mobile;
}

function savedScroll(): number {
  try {
    const value = Number(sessionStorage.getItem(SCROLL_KEY));
    return Number.isFinite(value) ? value : 0;
  } catch {
    return 0;
  }
}

export default function Runs() {
  const [runs, setRuns] = useState<Run[]>([]);
  const [sessionRuns, setSessionRuns] = useState<Run[]>([]);
  const [error, setError] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();
  const mobile = useMobile();

  const query = searchParams.get("q") ?? "";
  const filter = searchParams.get("verdict") ?? "ALL";
  const selectedId = searchParams.get("run");
  // The list filters are carried into the detail route so "Back to list"
  // restores exactly the list the operator was looking at.
  const listSearch = (() => {
    const next = new URLSearchParams(searchParams);
    next.delete("run");
    const value = next.toString();
    return value ? `?${value}` : "";
  })();

  function loadSession() {
    setSessionRuns(readSessionRuns().map(toRun));
  }

  async function load() {
    loadSession();
    try {
      const r = await fetch("/api/runs");
      if (r.status === 401) {
        setError("Sign in to view saved runs. Anonymous assessments below stay in this browser session only.");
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

  useEffect(() => {
    if (!mobile || selectedId) return;
    const position = savedScroll();
    requestAnimationFrame(() => window.scrollTo({ top: position, behavior: "auto" }));
  }, [mobile, selectedId, runs.length, sessionRuns.length]);

  function updateParams(changes: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setSearchParams(next);
  }

  function openRun(id: string) {
    try { sessionStorage.setItem(SCROLL_KEY, String(window.scrollY)); } catch { /* storage is optional */ }
    updateParams({ run: id });
  }

  function backToList() {
    updateParams({ run: null });
  }

  async function del(id: string) {
    if (!confirm("Delete this run?")) return;
    const sessionOnly = sessionRuns.some(run => run.id === id);
    if (sessionOnly) {
      removeSessionRun(id);
      if (selectedId === id) backToList();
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
    if (selectedId === id) backToList();
    setError("");
    await load();
  }

  const all = [...sessionRuns, ...runs];
  const visible = all.filter(r =>
    (filter === "ALL" || r.result.verdict === filter) &&
    (!query || `${r.id} ${r.intent?.Symbol ?? ""} ${r.result.verdict}`.toLowerCase().includes(query.toLowerCase()))
  );
  const selected = selectedId ? all.find(run => run.id === selectedId) ?? null : null;
  const showList = !mobile || !selectedId;
  const showDetail = !mobile || Boolean(selectedId);

  const list = <section className="panel" aria-label="Run list">
    <h2>Saved runs</h2>
    <div className="form-grid">
      <div className="field">
        <label htmlFor="run-search">Search</label>
        <input
          id="run-search"
          value={query}
          onChange={e => updateParams({ q: e.target.value || null })}
        />
      </div>
      <div className="field">
        <label htmlFor="run-filter">Verdict</label>
        <select id="run-filter" value={filter} onChange={e => updateParams({ verdict: e.target.value === "ALL" ? null : e.target.value })}>
          <option>ALL</option><option>ALLOW</option><option>HOLD</option><option>BLOCK</option>
        </select>
      </div>
    </div>
    <button className="btn secondary" onClick={load}>Refresh</button>
    <div className="row-list">
      {visible.map(r => <div className="run-row" key={r.id}>
        <Link className="run-row-summary" to={`/runs/${encodeURIComponent(r.id)}${listSearch ? `${listSearch}&list=${encodeURIComponent(listSearch.replace(/^\?/, ""))}` : ""}`}>
          <span className="mono">{r.createdAt} · {r.result.verdict} · {r.intent?.Symbol ?? "Not set"}</span>
        </Link>
        <div className="action-row">
          <button className="btn secondary" onClick={() => openRun(r.id)}>Open</button>
          <button className="btn secondary" onClick={() => del(r.id)}>Delete</button>
        </div>
      </div>)}
    </div>
    {!visible.length && !error && <p>No matching runs.</p>}
    {sessionRuns.length > 0 && <p className="notice">Anonymous assessments in this browser session: {sessionRuns.length}. These ledger entries are never sent or persisted on the server; the assessment request is processed server-side and is not retained as anonymous history. They disappear when the session ends.</p>}
  </section>;

  const detail = <section className="panel" aria-label="Run detail">
    {mobile && selectedId && <button className="btn secondary" onClick={backToList}>Back to list</button>}
    <h2>Run detail</h2>
    {selected ? <>
      <p className="mono">{selected.id}</p>
      <p>Policy version: {selected.policyVersion ?? "Not set"} · fallback: {selected.fallbackApplied ?? selected.result.freshness?.fallbackApplied ?? "none"}</p>
      <div className="row-list">{selected.result.checks?.map(c => <div className="row-item" key={c.checkId}><span>{c.checkId}</span><strong>{c.outcome}</strong></div>)}</div>
      {selected.result.evidence || selected.result.pairRegistry || selected.result.explanation || selected.result.freshness
        ? <RunEvidence result={selected.result} />
        : <p>No evidence references were retained with this run.</p>}
    </> : selectedId ? <p role="alert">That run is not available in this session.</p> : <p>Select a run to inspect its checks and provenance.</p>}
  </section>;

  return <div className="container">
    <div className="page-head">
      <span className="tag">SESSION ONLY</span>
      <h1>Run Ledger</h1>
      <p>Anonymous assessments remain visible for the current browser session only. Account history is owner-scoped and persists until deletion.</p>
    </div>
    {error && <div className="notice" role="status">{error} <GoogleSignIn callbackPath="/runs" /></div>}
    <div className="workbench">
      {showList && list}
      {showDetail && detail}
    </div>
  </div>;
}
