import { useEffect, useState } from "react";
import { Link } from "react-router";
import { GoogleSignIn } from "~/components/GoogleSignIn";
import { buildAgentRequestBody, buildIntegrationExample, buildIntegrationResponseExample, copyCredential } from "~/components/integrate/integration-helpers";

type PolicyOption = { id: string; policy: { name: string; version: number } };
type CopyState = { kind: "credential" | "request" | "response"; status: "idle" | "copied" | "unavailable" | "blocked" };

const requestExample = buildIntegrationExample();
const responseExample = buildIntegrationResponseExample();

function copyStatus(state: CopyState): string {
  if (state.kind !== "credential") return "";
  if (state.status === "copied") return "Credential copied.";
  if (state.status === "unavailable") return "Clipboard unavailable. Select the credential and copy it manually.";
  if (state.status === "blocked") return "Clipboard access was blocked. Select the credential and copy it manually.";
  return "";
}

export default function Integrate() {
  const [label, setLabel] = useState("");
  const [credential, setCredential] = useState("");
  const [agents, setAgents] = useState<Array<{ id: string; label: string; revokedAt?: string }>>([]);
  const [message, setMessage] = useState("");
  const [testResult, setTestResult] = useState("");
  const [testDetail, setTestDetail] = useState<string[]>([]);
  const [policies, setPolicies] = useState<PolicyOption[]>([]);
  const [policyId, setPolicyId] = useState("");
  const [testing, setTesting] = useState(false);
  const [copyState, setCopyState] = useState<CopyState>({ kind: "credential", status: "idle" });

  async function load() {
    const r = await fetch("/api/agents");
    if (r.status === 401) { setMessage("Sign in to manage agents."); return; }
    if (r.ok) { const d = await r.json(); setAgents(d.agents); }
  }

  async function loadPolicies() {
    const r = await fetch("/api/policies");
    if (r.status === 401) { setPolicies([]); return; }
    if (r.ok) {
      const d = await r.json();
      const list: PolicyOption[] = d.policies ?? [];
      setPolicies(list);
      setPolicyId(current => current || (list[0]?.id ?? ""));
    }
  }

  useEffect(() => { void load(); void loadPolicies(); }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    const r = await fetch("/api/agents", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ label }) });
    const d = await r.json();
    if (!r.ok) { setMessage(d.error ?? "Could not create agent"); return; }
    setCredential(d.credential);
    setCopyState({ kind: "credential", status: "idle" });
    setLabel("");
    await load();
  }

  async function copy(kind: CopyState["kind"], value: string) {
    const result = await copyCredential(value);
    setCopyState({ kind, status: result.ok ? "copied" : result.reason });
  }

  async function revoke(id: string) {
    if (!confirm("Revoke this agent credential?")) return;
    const r = await fetch("/api/agents", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "revoke", agentId: id }) });
    const d = await r.json();
    if (!r.ok) { setMessage(d.error ?? "Could not revoke credential"); return; }
    setMessage("Credential revoked. Further requests will be rejected.");
    await load();
  }

  async function runTest() {
    setTestResult("");
    setTestDetail([]);
    if (!credential) {
      setTestResult("Create or paste a credential before running the test. Create an agent, or paste a credential, and create or select a policy. You can create a policy from the Policies page or use the create-agent step on this page.");
      return;
    }
    if (!policyId) {
      setTestResult("Create or select a policy first. The agent endpoint evaluates against an owned policy. Create a policy from the Policies page or use the create-agent step on this page.");
      return;
    }
    setTesting(true);
    try {
      const response = await fetch("/api/v1/evaluate", {
        method: "POST",
        headers: { authorization: "Bearer " + credential, "content-type": "application/json" },
        body: JSON.stringify(buildAgentRequestBody(policyId, crypto.randomUUID())),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        setTestResult(`Assessment complete: ${data.verdict}`);
        setTestDetail((data.checks ?? []).map((c: { checkId: string; outcome: string; reason: string }) => `${c.checkId}: ${c.outcome}`));
      } else {
        setTestResult(data.error || `Test failed (${response.status})`);
        if (data.reason) setTestDetail([String(data.reason)]);
      }
    } catch {
      setTestResult("Test failed. Confirm the credential and policy configuration.");
    } finally {
      setTesting(false);
    }
  }

  return <div className="container">
    <div className="page-head"><span className="tag">PROTOCOL BENCH</span><h1>Connect an agent</h1><p>Issue a per-agent credential, review the real request shape, and run a non-executing assessment test.</p></div>
    <div className="workbench workbench-single">
      <section className="panel">
        <div className="workflow-step">
        <h2>1 · Explain the advisory boundary</h2>
        <div className="notice">Sentry provides informational, advisory assessments only. It is not investment advice and does not guarantee safety, suitability, accuracy, or outcomes. Sentry does not place, route, or execute orders and does not hold funds or assets. The calling agent/operator independently decides whether to act.</div>
        </div>

        <div className="workflow-step">
        <h2>2 · Onboard an account</h2>
        <p>Sign in before creating an agent. After sign-in, return to the create-agent step; this page remains available to complete setup.</p>
        <GoogleSignIn callbackPath="/integrate" />
        {message && <p role="alert">{message}</p>}
        </div>

        <div className="workflow-step">
        <h2 id="create-agent">3 · Create a named agent</h2>
        <p>Give the agent a name you can recognize in the credential list.</p>
        <form onSubmit={create}>
          <div className="field"><label htmlFor="agent-label">Agent label</label><input id="agent-label" required value={label} onChange={e => setLabel(e.target.value)} /></div>
          <button className="btn">Create agent</button>
        </form>
        </div>

        <div className="workflow-step">
        <h2>4 · Issue the credential once</h2>
        {credential ? <div className="notice">
          <strong>Store this credential securely</strong>
          <p>The server stores only its hash. This plaintext is shown only once at creation; it cannot be recovered later.</p>
          <pre aria-label="Newly issued credential">{credential}</pre>
          <div className="action-row">
            <button type="button" className="btn secondary" onClick={() => void copy("credential", credential)}>Copy credential</button>
            <span role="status" aria-live="polite">{copyStatus(copyState)}</span>
          </div>
        </div> : <p>Create an agent above to issue its credential. Credential setup resumes here after sign-in; the secret is never re-displayed after creation.</p>}
        </div>

        <div className="workflow-step">
        <h2>5 · Review the example request and response</h2>
        <p>Replace <code>{'<SENTRY_DEPLOYMENT_ORIGIN>'}</code>, <code>{'<AGENT_CREDENTIAL>'}</code>, and <code>{'<YOUR_POLICY_ID>'}</code>. The intent is inert example data only.</p>
        <pre aria-label="Example agent request">{requestExample}</pre>
        <div className="action-row">
          <button type="button" className="btn secondary" onClick={() => void copy("request", requestExample)}>Copy example request</button>
          {copyState.kind === "request" && copyState.status === "copied" && <span role="status" aria-live="polite">Example request copied.</span>}
          {copyState.kind === "request" && (copyState.status === "unavailable" || copyState.status === "blocked") && <span role="status" aria-live="polite">Clipboard unavailable or blocked. Select the example and copy it manually.</span>}
        </div>
        <pre aria-label="Example agent response">{responseExample}</pre>
        <div className="action-row">
          <button type="button" className="btn secondary" onClick={() => void copy("response", responseExample)}>Copy example response</button>
          {copyState.kind === "response" && copyState.status === "copied" && <span role="status" aria-live="polite">Example response copied.</span>}
          {copyState.kind === "response" && (copyState.status === "unavailable" || copyState.status === "blocked") && <span role="status" aria-live="polite">Clipboard unavailable or blocked. Select the example and copy it manually.</span>}
        </div>
        </div>

        <div className="workflow-step">
        <h2>6 · Run a non-executing test</h2>
        <p>The endpoint evaluates inert intent only. It never submits, routes, or executes an order.</p>
        {!credential && <p className="notice">Create or paste a credential before running the test. <Link to="/policies">Create or select a policy</Link>, then return to the <a href="#create-agent">create-agent step</a>.</p>}
        <div className="field">
          <label htmlFor="test-credential">Credential for this test</label>
          <input id="test-credential" type="password" autoComplete="off" value={credential} onChange={e => setCredential(e.target.value)} aria-describedby="credential-storage-note" />
          <p id="credential-storage-note">This credential stays in this page only. It is not written to browser storage or a cookie, and is sent only as the authorization header to the evaluation API.</p>
        </div>
        <div className="field">
          <label htmlFor="test-policy">Policy used by the test</label>
          <select id="test-policy" value={policyId} onChange={e => setPolicyId(e.target.value)}>
            {!policies.length && <option value="">No saved policies. Create one first</option>}
            {policies.map(p => <option key={p.id} value={p.id}>{p.policy.name} · v{p.policy.version}</option>)}
          </select>
        </div>
        {!policies.length && <p className="notice">The agent endpoint evaluates against a policy owned by the credential. <Link to="/policies">Create a policy</Link>, then return to the <a href="#create-agent">create-agent step</a> to run the test.</p>}
        <button type="button" className="btn" onClick={runTest} disabled={testing}>{testing ? "Running…" : "Run test"}</button>
        {testResult && <div className="notice" role="status">{testResult}</div>}
        {testDetail.length > 0 && <ul className="rule-summary">{testDetail.map((line, index) => <li key={index}>{line}</li>)}</ul>}
        </div>

        <div className="workflow-step">
        <h2>7 · Manage or revoke credentials</h2>
        <div className="row-list">{agents.map(a => <div className="row-item" key={a.id}><span>{a.label}</span><button className="btn secondary" onClick={() => revoke(a.id)}>{a.revokedAt ? "Revoked" : "Revoke"}</button></div>)}</div>
        <button type="button" className="btn secondary" onClick={load}>Refresh agents</button>
        </div>
      </section>
    </div>
  </div>;
}
