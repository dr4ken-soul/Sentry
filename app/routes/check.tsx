import { resolveCentaurAccess } from "~/lib/centaur-access";
import { useEffect, useRef, useState } from "react";
import { useLoaderData } from "react-router";
import type { Route } from "./+types/check";
import { CheckTable, Verdict } from "~/components/Verdict";
import { GoogleSignIn } from "~/components/GoogleSignIn";
import type { EvaluationResult, TradeIntent } from "~/lib/types";
import { appendSessionRun } from "~/lib/session-runs";
import { repository } from "~/lib/persistence";
import { ownerIdFromSession } from "~/lib/session.server";

const initial: TradeIntent = {
  schema: "FIX.4.4:NewOrderSingle@JSONv1",
  header: { MsgType: "D" },
  ClOrdID: "demo-1",
  Symbol: "BTC/USD",
  Side: "1",
  TransactTime: new Date().toISOString(),
  OrderQty: "0.5",
  OrdType: "2",
  Price: "60000",
  TimeInForce: "0",
};
const storageKey = "sentry:anonymous-check";
const pendingSaveKey = "sentry:pending-save";
const samplePolicyId = "sample-demo-v1";

type PolicyOption = { id: string; name: string; version: number };
type PendingSave = { intent: TradeIntent; policyId: string; mode: "sample" | "live" };

export async function loader({ request }: Route.LoaderArgs) {
  const owner = await ownerIdFromSession(request);
  const policies: PolicyOption[] = owner
    ? (await repository.listPolicies(owner)).map(stored => ({ id: stored.id, name: stored.policy.name, version: stored.policy.version }))
    : [];
  const liveAvailable = Boolean(
    process.env.CENTAUR_API_KEY &&
    process.env.CENTAUR_LIVE_ENABLED === "true" &&
    resolveCentaurAccess(process.env).allowed,
  );
  return { authenticated: Boolean(owner), policies, liveAvailable };
}

export default function Check() {
  const loaderData = useLoaderData<typeof loader>();
  const [intent, setIntent] = useState(initial);
  const [mode, setMode] = useState<"sample" | "live">("sample");
  const [policyId, setPolicyId] = useState(samplePolicyId);
  const [error, setError] = useState("");
  const [result, setResult] = useState<EvaluationResult | null>(null);
  const [explanationState, setExplanationState] = useState<"available" | "unavailable">("unavailable");
  const [pending, setPending] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const requestId = useRef(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const liveAvailable = loaderData.liveAvailable;

  useEffect(() => { setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as { intent?: TradeIntent; result?: EvaluationResult; policyId?: string };
        if (parsed.intent) setIntent(parsed.intent);
        if (parsed.result) setResult(parsed.result);
        if (parsed.policyId) setPolicyId(parsed.policyId);
      }
    } catch { /* session storage is optional */ }
  }, []);
  useEffect(() => {
    try { sessionStorage.setItem(storageKey, JSON.stringify({ intent, result, policyId })); } catch { /* session storage is optional */ }
  }, [intent, result, policyId]);

  async function saveRun() {
    if (!result) return;
    setSaving(true);
    setError("");
    setSaveMessage("");
    try {
      const endpoint = mode === "sample" ? "/api/checks/sample" : "/api/checks/live";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ intent, policyId, mode, save: true }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) {
        const pendingSave: PendingSave = { intent, policyId, mode };
        sessionStorage.setItem(pendingSaveKey, JSON.stringify(pendingSave));
        setSaveMessage("Sign in with Google so Sentry can save this run to your account. Your check remains available in this session.");
        return;
      }
      if (!response.ok) {
        setError(data.reason ?? data.error ?? "Could not save run");
        return;
      }
      sessionStorage.removeItem(pendingSaveKey);
      setSaveMessage("Run saved to your account.");
    } catch {
      setError("Could not save run. Check the connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    if (!loaderData.authenticated) return;
    const raw = sessionStorage.getItem(pendingSaveKey);
    if (!raw) return;
    try {
      const pendingSave = JSON.parse(raw) as PendingSave;
      if (!pendingSave.intent || !pendingSave.policyId) { sessionStorage.removeItem(pendingSaveKey); return; }
      setIntent(pendingSave.intent);
      setPolicyId(pendingSave.policyId);
      setMode(pendingSave.mode);
      sessionStorage.removeItem(pendingSaveKey);
      void (async () => {
        const endpoint = pendingSave.mode === "sample" ? "/api/checks/sample" : "/api/checks/live";
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ intent: pendingSave.intent, policyId: pendingSave.policyId, mode: pendingSave.mode, save: true }),
        });
        const data = await response.json().catch(() => ({}));
        setSaveMessage(response.ok ? "Run saved to your account." : data.error ?? "Could not resume saving the run.");
      })();
    } catch {
      sessionStorage.removeItem(pendingSaveKey);
    }
  }, [loaderData.authenticated]);

  async function run(event: React.FormEvent) {
    event.preventDefault();
    if (pending) return;
    const id = ++requestId.current;
    setPending(true);
    setError("");
    try {
      const endpoint = mode === "sample" ? "/api/checks/sample" : "/api/checks/live";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json", "x-request-id": String(id) },
        body: JSON.stringify({ intent, policyId, requestId: id }),
      });
      const data = await response.json();
      if (id !== requestId.current) return;
      if (!response.ok) {
        setError(data.reason ?? data.error ?? data.sourceStatus ?? "Check failed");
        setExplanationState("unavailable");
        return;
      }
      setResult(data);
      setExplanationState(data.explanation?.status === "available" && data.explanation.text ? "available" : "unavailable");
      appendSessionRun({
        id: `${mode}-${Date.now()}-${id}`,
        createdAt: new Date().toISOString(),
        verdict: data.verdict,
        symbol: intent.Symbol,
        checks: (data.checks ?? []).map((check: { checkId: string; outcome: string; reason: string }) => ({ checkId: check.checkId, outcome: check.outcome, reason: check.reason })),
        evidence: (data.evidence ?? []).map((source: { sourceType: string; sourceId?: string; url?: string; attribution?: string; sourceAt?: string }) => ({
          sourceType: source.sourceType,
          sourceId: source.sourceId,
          url: source.url,
          attribution: source.attribution,
          sourceAt: source.sourceAt,
        })),
        explanation: { status: explanationState },
        pairRegistry: data.pairRegistry,
        freshness: data.freshness,
      });
    } catch {
      if (id === requestId.current) {
        setError("Check failed");
        setExplanationState("unavailable");
      }
    } finally {
      if (id === requestId.current) setPending(false);
    }
  }

  const set = (key: keyof TradeIntent, value: string) => setIntent(current => ({ ...current, [key]: value }));
  const policies: PolicyOption[] = [{ id: samplePolicyId, name: "Public sample demo policy", version: 1 }, ...loaderData.policies];

  return <div className="container">
    <div className="page-head">
      <span className={`tag ${mode === "live" && !liveAvailable ? "unavailable" : ""}`}>{mode === "sample" ? "SAMPLE DATA" : "LIVE CENTAUR"}</span>
      <h1>Decision Bench</h1>
      <p>Run a deterministic advisory assessment. Live mode never uses sample evidence.</p>
    </div>
    <div className="workbench">
      <section className="panel">
        <h2>Mode</h2>
        <div className="segmented" role="group" aria-label="Assessment mode">
          <button type="button" className={mode === "sample" ? "active" : ""} aria-pressed={mode === "sample"} onClick={() => setMode("sample")}>SAMPLE DATA</button>
          <button type="button" className={mode === "live" ? "active" : ""} aria-pressed={mode === "live"} disabled={!liveAvailable} onClick={() => setMode("live")}>LIVE CENTAUR</button>
        </div>
        <div className="notice" role="status">{liveAvailable
          ? "Live Centaur access and operator terms are confirmed by the server."
          : "LIVE CENTAUR unavailable: the server has not confirmed operator credentials, enablement, account access, licence and terms. The configured policy fallback applies; no sample evidence is substituted."}</div>
        <h2>Policy</h2>
        <div className="field">
          <label htmlFor="policy">Policy used by this check</label>
          <select id="policy" value={policyId} onChange={event => setPolicyId(event.target.value)}>
            {policies.map(policy => <option key={policy.id} value={policy.id}>{policy.name} · v{policy.version}</option>)}
          </select>
        </div>
        <h2>Proposed intent</h2>
        <form onSubmit={run}>
          <div className="form-grid">
            <div className="field"><label htmlFor="ClOrdID">ClOrdID</label><input id="ClOrdID" value={intent.ClOrdID} onChange={event => set("ClOrdID", event.target.value)} /></div>
            <div className="field"><label htmlFor="Symbol">Pair</label><input id="Symbol" value={intent.Symbol} onChange={event => set("Symbol", event.target.value)} /></div>
            <div className="field"><label htmlFor="Side">Side</label><select id="Side" value={intent.Side} onChange={event => set("Side", event.target.value)}><option value="1">Buy</option><option value="2">Sell</option></select></div>
            <div className="field"><label htmlFor="TransactTime">TransactTime</label><input id="TransactTime" type="datetime-local" value={intent.TransactTime} onChange={event => set("TransactTime", new Date(event.target.value).toISOString())} /></div>
            <div className="field"><label htmlFor="OrderQty">OrderQty</label><input id="OrderQty" value={intent.OrderQty} onChange={event => set("OrderQty", event.target.value)} /></div>
            <div className="field"><label htmlFor="OrdType">Order type</label><select id="OrdType" value={intent.OrdType} onChange={event => { const value = event.target.value as "1" | "2"; setIntent(current => ({ ...current, OrdType: value, Price: value === "1" ? undefined : current.Price })); }}><option value="2">Limit</option><option value="1">Market</option></select></div>
            <div className="field"><label htmlFor="Price">Price</label><input id="Price" disabled={intent.OrdType !== "2"} value={intent.Price ?? ""} onChange={event => set("Price", event.target.value)} /></div>
            <div className="field"><label htmlFor="TimeInForce">Time in force</label><select id="TimeInForce" value={intent.TimeInForce} onChange={event => set("TimeInForce", event.target.value)}><option value="0">Day</option><option value="1">Good Till Cancel</option><option value="3">Immediate or Cancel</option><option value="4">Fill or Kill</option></select></div>
          </div>
          <button className="btn" disabled={pending}>{pending ? "Checking" : "Run check"}</button>
        </form>
      </section>
      <section className="result-column">
        {error && <div className="notice error" role="alert">{error}</div>}
        {result && <>
          <Verdict result={result} />
          <section className="panel">
            <h2>Gate Trace</h2>
            <ol className="gate-trace" data-motion="one-pass" data-reduced-motion={reducedMotion ? "static" : "animated"}>
              <li>Intent</li><li>Evidence</li><li>Policy</li><li>Verdict</li>
            </ol>
          </section>
          <section className="panel">
            <h2>Rule outcomes</h2>
            <CheckTable result={result} />
          </section>
          <section className="panel">
            <h2>Evidence</h2>
            {result.evidence.length ? result.evidence.map((evidence, index) => <div key={`${evidence.sourceId ?? "source"}-${index}`}>
              <p><strong>{evidence.attribution ?? evidence.sourceType}</strong>{evidence.sourceId && <span className="mono"> · {evidence.sourceId}</span>}</p>
              {evidence.url && <p><a href={evidence.url} target="_blank" rel="noreferrer">Original source</a></p>}
              {evidence.sourceAt && <p className="mono">Source time: {evidence.sourceAt}</p>}
            </div>) : <p>No permitted evidence was returned.</p>}
          </section>
          <section className="panel">
            <h2>Pair registry</h2>
            <p className="mono">{result.pairRegistry.version} · {result.pairRegistry.source}</p>
            <p className="mono">Reviewed: {result.pairRegistry.reviewedAt}</p>
          </section>
          <section className="panel">
            <h2>Freshness</h2>
            <p><span className="mono">{result.freshness.state}</span>{result.freshness.ageSeconds != null && ` · ${result.freshness.ageSeconds}s`}{result.freshness.fallbackApplied && ` · fallback ${result.freshness.fallbackApplied}`}</p>
          </section>
          <section className="panel">
            <h2>Explanation</h2>
            {explanationState === "available" && result.explanation.text
              ? <p>{result.explanation.text}</p>
              : <p>Explanation unavailable</p>}
          </section>
          <section className="panel">
            <h2>Save run</h2>
            <button type="button" className="btn" disabled={saving} onClick={() => void saveRun()}>{saving ? "Saving" : "Save run"}</button>
            {saveMessage && <p role="status">{saveMessage}</p>}
            {!loaderData.authenticated && <div className="notice">An account is required to save a run so Sentry can persist it securely to your owner-scoped history. <GoogleSignIn callbackPath="/check" label="Sign in with Google to save" /></div>}
          </section>
        </>}
      </section>
    </div>
    <div className="notice">Sentry provides informational, advisory assessments only. It is not investment advice and does not guarantee safety, suitability, accuracy, or outcomes. Sentry does not place, route, or execute orders and does not hold funds or assets. The calling agent/operator independently decides whether to act.</div>
  </div>;
}
