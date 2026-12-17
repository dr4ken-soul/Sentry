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
import { livePolicy, samplePolicy } from "~/lib/policy";

const initial: TradeIntent = {
  schema: "FIX.Latest:NewOrderSingle@JSONv1",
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
const samplePolicyId = samplePolicy.id;
const livePolicyId = livePolicy.id;

type PolicyOption = { id: string; name: string; version: number };
type AssessmentMode = "sample" | "live";
type SourceStatus = "denied" | "rate_limited" | "partial" | "incomplete" | "unavailable" | string;
type AssessmentResponse = EvaluationResult & {
  mode?: AssessmentMode;
  policyId?: string;
  policyVersion?: number;
  pendingRunId?: string;
  sourceStatus?: SourceStatus;
  reason?: string;
  error?: string;
};
type ResultProvenance = {
  mode: AssessmentMode;
  policyId: string;
  policyVersion: number;
  pendingRunId?: string;
  /**
   * The id Runs can actually resolve for this assessment.
   *
   * The pending run id is the SERVER-owned handle used to save the run. The
   * Runs page selects by the anonymous session-run id or, once saved, by the
   * durable saved-run id, so the originating-run link carries this one.
   */
  originatingRunId?: string;
  originatingRunKind?: "session" | "saved";
};
type ReviewedAssessment = {
  result: AssessmentResponse;
  provenance: ResultProvenance;
};
export type StoredCheck = {
  intent?: TradeIntent;
  mode?: AssessmentMode;
  assessment?: ReviewedAssessment | null;
};
type PendingSave = { pendingRunId: string };

type Fetcher = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

export function policyOptionsForMode(mode: AssessmentMode, accountPolicies: PolicyOption[]): PolicyOption[] {
  const builtIn: PolicyOption = mode === "sample"
    ? { id: samplePolicy.id, name: samplePolicy.name, version: samplePolicy.version }
    : { id: livePolicy.id, name: livePolicy.name, version: livePolicy.version };
  return [builtIn, ...accountPolicies.filter(policy => policy.id !== builtIn.id)];
}

export function assessmentMatchesContext(
  assessment: ReviewedAssessment | null,
  context: { mode: AssessmentMode; policyId: string },
): boolean {
  return Boolean(
    assessment &&
    assessment.provenance.mode === context.mode &&
    assessment.provenance.policyId === context.policyId &&
    assessment.result.mode === context.mode &&
    assessment.result.policyId === context.policyId
  );
}

export function invalidateAssessmentForContext(
  assessment: ReviewedAssessment | null,
  context: { mode: AssessmentMode; policyId: string },
): ReviewedAssessment | null {
  return assessmentMatchesContext(assessment, context) ? assessment : null;
}

export async function requestAssessment(fetcher: Fetcher, endpoint: string, body: unknown) {
  const response = await fetcher(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({})) as AssessmentResponse;
  return { ok: response.ok, status: response.status, data };
}

export function sourceStatusMessage(status: SourceStatus): string {
  switch (status) {
    case "denied": return "Centaur access was denied. The configured policy fallback was applied.";
    case "rate_limited": return "Centaur is rate limited. The configured policy fallback was applied.";
    case "partial": return "Centaur returned partial evidence. The configured policy fallback was applied.";
    case "incomplete": return "Centaur returned incomplete evidence. The configured policy fallback was applied.";
    case "unavailable": return "Centaur evidence is unavailable. The configured policy fallback was applied.";
    default: return `Centaur source status: ${status}. The configured policy fallback was applied.`;
  }
}

export function restoreStoredAssessment(stored: StoredCheck | null): ReviewedAssessment | null {
  if (!stored?.mode || !stored.assessment) return null;
  const { result, provenance } = stored.assessment;
  if (provenance.mode !== stored.mode || result.mode !== provenance.mode) return null;
  if (provenance.policyId !== result.policyId) return null;
  const expectedRegistry = provenance.mode === "sample" ? "sample fixture" : "Sentry approved registry";
  if (result.pairRegistry.source !== expectedRegistry) return null;
  return { result, provenance };
}

export async function requestExplanation(
  fetcher: Fetcher,
  body: { result: AssessmentResponse; intent: TradeIntent; policyId: string; mode: AssessmentMode },
): Promise<{ status: "available" | "unavailable" | "not_requested"; text?: string }> {
  try {
    const response = await fetcher("/api/explain", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok) return { status: "unavailable" };
    const data = await response.json() as { status?: string; text?: string };
    if (data.status === "available" && data.text) return { status: "available", text: data.text };
    if (data.status === "not_requested") return { status: "not_requested" };
    return { status: "unavailable" };
  } catch {
    return { status: "unavailable" };
  }
}

export async function saveReviewedRun(fetcher: Fetcher, pendingRunId?: string) {
  if (!pendingRunId) throw new Error("This completed check has no pending run id to save.");
  const response = await fetcher(`/api/runs/${encodeURIComponent(pendingRunId)}/save`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ runId: pendingRunId }),
  });
  const data = await response.json().catch(() => ({})) as { error?: string; reason?: string; runId?: string; id?: string };
  if (!response.ok) throw new Error(data.reason ?? data.error ?? "Could not save run");
  return data;
}

export function RecoveryPanel({ status, reason, result }: { status: SourceStatus; reason?: string; result: AssessmentResponse }) {
  return <section className="panel" aria-labelledby="recovery-title">
    <h2 id="recovery-title">Live evidence recovery</h2>
    <p><span className="mono">Source status: {status}</span></p>
    <p>{sourceStatusMessage(status)}</p>
    {reason && <p>{reason}</p>}
    <Verdict result={result} />
    <h3>Rule outcomes</h3>
    <CheckTable result={result} />
    <h3>Freshness and fallback</h3>
    <p><span className="mono">{result.freshness.state}</span>{result.freshness.ageSeconds != null && ` · ${result.freshness.ageSeconds}s`}{result.freshness.fallbackApplied && ` · fallback ${result.freshness.fallbackApplied}`}</p>
  </section>;
}

export function ExplanationPanel({ status, text }: {
  status: "available" | "unavailable" | "not_requested";
  text?: string;
}) {
  if (status === "available" && text) return <section className="panel"><h2>Explanation</h2><p>{text}</p></section>;
  return <section className="panel"><h2>Explanation</h2><p>{status === "not_requested" ? "Explanation not requested" : "Explanation unavailable"}</p></section>;
}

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
  const [mode, setMode] = useState<AssessmentMode>("sample");
  const [policyId, setPolicyId] = useState(samplePolicyId);
  const [error, setError] = useState("");
  const [assessment, setAssessment] = useState<ReviewedAssessment | null>(null);
  const [recovery, setRecovery] = useState<{ status: SourceStatus; reason?: string } | null>(null);
  const [explanationState, setExplanationState] = useState<"available" | "unavailable" | "not_requested">("not_requested");
  const [explanationText, setExplanationText] = useState<string | undefined>();
  const [pending, setPending] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const requestId = useRef(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const liveAvailable = loaderData.liveAvailable;
  const policies = policyOptionsForMode(mode, loaderData.policies);
  const selectedPolicy = policies.find(policy => policy.id === policyId);

  /**
   * The run id the originating-run link resolves against, and the Gate Trace
   * key. Both change for every completed assessment so the trace re-illuminates
   * and the Sources link points at a run Runs can actually open.
   */
  const originatingRunId = assessment?.provenance.originatingRunId
    ?? assessment?.provenance.pendingRunId
    ?? assessment?.result.runId
    ?? "";
  const originatingRunKind = assessment?.provenance.originatingRunKind ?? "session";
  const gateTraceKey = originatingRunId || "no-run";

  useEffect(() => { setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as StoredCheck;
        if (parsed.intent) setIntent(parsed.intent);
        const restored = restoreStoredAssessment(parsed);
        if (restored) {
          setMode(restored.provenance.mode);
          setPolicyId(restored.provenance.policyId);
          setAssessment(restored);
          setExplanationState("not_requested");
        }
      }
    } catch { /* session storage is optional */ }
  }, []);
  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({
        intent,
        mode: assessment?.provenance.mode ?? mode,
        assessment,
      } satisfies StoredCheck));
    } catch { /* session storage is optional */ }
  }, [intent, mode, assessment]);

  async function saveRun() {
    const pendingRunId = assessment?.provenance.pendingRunId;
    if (!pendingRunId) {
      setError("This assessment has no server-owned pending run id, so it cannot be saved.");
      return;
    }
    setSaving(true);
    setError("");
    setSaveMessage("");
    try {
      if (!loaderData.authenticated) {
        sessionStorage.setItem(pendingSaveKey, JSON.stringify({ pendingRunId } satisfies PendingSave));
        setSaveMessage("An account is required to save a run so Sentry can persist it securely to your owner-scoped history. Sign in to continue.");
        const response = await fetch("/auth/sign-in/social", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ provider: "google", callbackURL: `${window.location.origin}/check` }),
        });
        const data = await response.json().catch(() => ({})) as { url?: string; message?: string };
        if (!response.ok || !data.url) throw new Error(data.message ?? "Sign-in is not available yet.");
        window.location.assign(data.url);
        return;
      }
      const saved = await saveReviewedRun(fetch, pendingRunId);
      sessionStorage.removeItem(pendingSaveKey);
      const savedRunId = saved.runId ?? saved.id;
      if (savedRunId) {
        setAssessment(current => current ? {
          ...current,
          provenance: { ...current.provenance, originatingRunId: savedRunId, originatingRunKind: "saved" },
        } : current);
      }
      setSaveMessage("Run saved to your account.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save run. Check the connection and try again.");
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
      if (!pendingSave.pendingRunId) { sessionStorage.removeItem(pendingSaveKey); return; }
      sessionStorage.removeItem(pendingSaveKey);
      void (async () => {
        try {
          await saveReviewedRun(fetch, pendingSave.pendingRunId);
          setSaveMessage("Run saved to your account.");
        } catch (cause) {
          setSaveMessage(cause instanceof Error ? cause.message : "Could not resume saving the run.");
        }
      })();
    } catch {
      sessionStorage.removeItem(pendingSaveKey);
    }
  }, [loaderData.authenticated]);

  async function run(event: React.FormEvent) {
    event.preventDefault();
    if (pending) return;
    const id = ++requestId.current;
    const requestedMode = mode;
    const requestedPolicyId = policyId;
    const requestedPolicyVersion = selectedPolicy?.version ?? 1;
    setPending(true);
    setError("");
    setRecovery(null);
    setAnnouncement("Checking…");
    try {
      const endpoint = requestedMode === "sample" ? "/api/checks/sample" : "/api/checks/live";
      const response = await requestAssessment(fetch, endpoint, { intent, policyId: requestedPolicyId, requestId: id });
      if (id !== requestId.current) return;
      const data = response.data;
      const hasFallbackResult = Boolean(data.verdict && data.checks && data.freshness);
      if (!response.ok && !hasFallbackResult) {
        setError(data.reason ?? data.error ?? data.sourceStatus ?? "Check failed");
        setAnnouncement("Check failed.");
        return;
      }
      if (data.mode && data.mode !== requestedMode) {
        setError("The server returned a result with different provenance than the selected mode.");
        setAnnouncement("Check failed.");
        return;
      }
      if (data.policyId && data.policyId !== requestedPolicyId) {
        setError("The server returned a result with different provenance than the selected policy.");
        setAnnouncement("Check failed.");
        return;
      }
      // The anonymous session-run id is created before the result is stored so
      // the originating-run link resolves against the Runs page.
      const sessionRunId = `${requestedMode}-${Date.now()}-${id}`;
      const reviewed: ReviewedAssessment = {
        result: { ...data, mode: requestedMode, policyId: requestedPolicyId },
        provenance: {
          mode: requestedMode,
          policyId: requestedPolicyId,
          policyVersion: data.policyVersion ?? requestedPolicyVersion,
          pendingRunId: data.pendingRunId,
          originatingRunId: sessionRunId,
          originatingRunKind: "session",
        },
      };
      setAssessment(reviewed);
      setRecovery(response.ok ? null : {
        status: data.sourceStatus ?? "unavailable",
        reason: data.reason ?? data.error,
      });
      setAnnouncement(`Result ready: ${data.verdict}.`);
      appendSessionRun({
        id: sessionRunId,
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
        explanation: { status: "not_requested" },
        pairRegistry: data.pairRegistry,
        freshness: data.freshness,
      });
      void requestExplanation(fetch, { result: reviewed.result, intent, policyId: requestedPolicyId, mode: requestedMode }).then(explanation => {
        if (id !== requestId.current) return;
        setExplanationState(explanation.status);
        setExplanationText(explanation.text);
      });
    } catch {
      if (id === requestId.current) {
        setError("Check failed");
        setExplanationState("unavailable");
        setAnnouncement("Check failed.");
      }
    } finally {
      if (id === requestId.current) setPending(false);
    }
  }

  const set = (key: keyof TradeIntent, value: string) => setIntent(current => ({ ...current, [key]: value }));
  const result = assessment?.result ?? null;

  function changeMode(nextMode: AssessmentMode) {
    if (nextMode === mode) return;
    const nextPolicyId = policyId === samplePolicyId || policyId === livePolicyId
      ? (nextMode === "sample" ? samplePolicyId : livePolicyId)
      : policyId;
    setMode(nextMode);
    setPolicyId(nextPolicyId);
    setAssessment(invalidateAssessmentForContext(assessment, { mode: nextMode, policyId: nextPolicyId }));
    setRecovery(null);
    setError("");
    setSaveMessage("");
    setExplanationState("not_requested");
    setExplanationText(undefined);
    setAnnouncement("The selected mode changed. Run the check again.");
  }

  function changePolicy(nextPolicyId: string) {
    if (nextPolicyId === policyId) return;
    setPolicyId(nextPolicyId);
    setAssessment(invalidateAssessmentForContext(assessment, { mode, policyId: nextPolicyId }));
    setRecovery(null);
    setError("");
    setSaveMessage("");
    setExplanationState("not_requested");
    setExplanationText(undefined);
    setAnnouncement("The selected policy changed. Run the check again.");
  }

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
          <button type="button" className={mode === "sample" ? "active" : ""} aria-pressed={mode === "sample"} onClick={() => changeMode("sample")}>SAMPLE DATA</button>
          <button type="button" className={mode === "live" ? "active" : ""} aria-pressed={mode === "live"} disabled={!liveAvailable} onClick={() => changeMode("live")}>LIVE CENTAUR</button>
        </div>
        {!liveAvailable && <div className="notice" role="status">LIVE CENTAUR unavailable: the server has not confirmed operator credentials, enablement, account access, licence and terms. The configured policy fallback applies; no sample evidence is substituted.</div>}
        <h2>Policy</h2>
        <div className="field">
          <label htmlFor="policy">Policy used by this check</label>
          <select id="policy" value={policyId} onChange={event => changePolicy(event.target.value)}>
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
        <p role="status" aria-live="polite" aria-atomic="true">{announcement}</p>
        {error && <div className="notice error" role="alert">{error}</div>}
        {recovery && result && <RecoveryPanel status={recovery.status} reason={recovery.reason} result={result} />}
        {result && assessment && <>
          <p className="tag">{assessment.provenance.mode === "sample" ? "SAMPLE DATA" : "LIVE CENTAUR"} · {assessment.provenance.policyId} · v{assessment.provenance.policyVersion}</p>
          {result.sourceStatus && <p className="mono">Source status: {result.sourceStatus}</p>}
          <Verdict result={result} />
          <section className="panel" key={gateTraceKey}>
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
              {evidence.sourceId && <p><a href={`/sources?source=${encodeURIComponent(evidence.sourceId)}&run=${encodeURIComponent(originatingRunId)}&runKind=${encodeURIComponent(originatingRunKind)}`}>Open evidence ledger</a></p>}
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
          <ExplanationPanel status={explanationState} text={explanationText} />
          <section className="panel">
            <h2>Save run</h2>
            <button type="button" className="btn" disabled={saving} onClick={() => void saveRun()}>{saving ? "Saving" : "Save run"}</button>
            {saveMessage && <p role="status">{saveMessage}</p>}
            {!loaderData.authenticated && <div className="notice">An account is required to save a run so Sentry can persist it securely to your owner-scoped history. <GoogleSignIn callbackPath="/check" label="Sign in to save" /></div>}
          </section>
        </>}
      </section>
    </div>
    <div className="notice">Sentry provides informational, advisory assessments only. It is not investment advice and does not guarantee safety, suitability, accuracy, or outcomes. Sentry does not place, route, or execute orders and does not hold funds or assets. The calling agent/operator independently decides whether to act.</div>
  </div>;
}
