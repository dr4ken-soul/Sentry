import { useEffect, useState } from "react";
import { Link } from "react-router";
import { GoogleSignIn } from "~/components/GoogleSignIn";

const example = `curl https://your-host/api/v1/evaluate -H "Authorization: Bearer ***" -H "Content-Type: application/json" -d '{"mode":"agent","policyId":"your-policy-id","intent":{...}}'`;

type PolicyOption = { id: string; policy: { name: string; version: number } };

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

  async function load() {
    const r = await fetch("/api/agents");
    if (r.status === 401) { setMessage("Sign in with Google to manage agents."); return; }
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
    setLabel("");
    await load();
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
    if (!credential) { setTestResult("Create or paste a credential before running the test."); return; }
    if (!policyId) { setTestResult("Create or select a policy first — the agent endpoint evaluates against an owned policy."); return; }
    setTesting(true);
    try {
      const response = await fetch("/api/v1/evaluate", {
        method: "POST",
        headers: { authorization: "Bearer " + credential, "content-type": "application/json" },
        body: JSON.stringify({
          mode: "agent",
          policyId,
          intent: { schema: "FIX.4.4:NewOrderSingle@JSONv1", header: { MsgType: "D" }, ClOrdID: "protocol-test", Symbol: "BTC/USD", Side: "1", TransactTime: new Date().toISOString(), OrderQty: "0.5", OrdType: "2", Price: "60000", TimeInForce: "0" },
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        setTestResult(`Assessment complete: ${data.verdict}`);
        setTestDetail((data.checks ?? []).map((c: { checkId: string; outcome: string; reason: string }) => `${c.checkId} — ${c.outcome}`));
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
    <div className="workbench">
      <section className="panel">
        <h2>1 · Create a named agent</h2>
        <p>Google sign-in is required. The secret appears once; only its hash is stored.</p>
        <form onSubmit={create}>
          <div className="field"><label htmlFor="agent-label">Agent label</label><input id="agent-label" required value={label} onChange={e => setLabel(e.target.value)} /></div>
          <button className="btn">Create agent</button>
          <button type="button" className="btn secondary" onClick={load}>Refresh agents</button>
        </form>
        {credential && <div className="notice" role="status"><strong>Copy this credential now</strong><pre>{credential}</pre></div>}
        <h2>2 · Manage credentials</h2>
        <div className="row-list">{agents.map(a => <div className="row-item" key={a.id}><span>{a.label}</span><button className="btn secondary" onClick={() => revoke(a.id)}>{a.revokedAt ? "Revoked" : "Revoke"}</button></div>)}</div>
        <h2>3 · Evaluate an intent</h2>
        <pre>{example}</pre>
        <h2>4 · Non-executing test</h2>
        <p>The endpoint evaluates inert intent only. It never submits, routes, or executes an order.</p>
        <div className="field">
          <label htmlFor="test-policy">Policy used by the test</label>
          <select id="test-policy" value={policyId} onChange={e => setPolicyId(e.target.value)}>
            {!policies.length && <option value="">No saved policies — create one first</option>}
            {policies.map(p => <option key={p.id} value={p.id}>{p.policy.name} · v{p.policy.version}</option>)}
          </select>
        </div>
        {!policies.length && <p className="notice">The agent endpoint evaluates against a policy owned by the credential. <Link to="/policies">Create a policy</Link> to run the test.</p>}
        <button type="button" className="btn" onClick={runTest} disabled={testing}>{testing ? "Running…" : "Run test"}</button>
        {testResult && <div className="notice" role="status">{testResult}</div>}
        {testDetail.length > 0 && <ul className="rule-summary">{testDetail.map((line, index) => <li key={index}>{line}</li>)}</ul>}
      </section>
      <section className="panel"><h2>Advisory boundary</h2><p>Account onboarding begins when you create an agent. <GoogleSignIn callbackPath="/integrate" /></p><div className="notice">Sentry provides informational, advisory assessments only. It is not investment advice and does not guarantee safety, suitability, accuracy, or outcomes. Sentry does not place, route, or execute orders and does not hold funds or assets. The calling agent/operator independently decides whether to act.</div>{message && <p role="alert">{message}</p>}</section>
    </div>
  </div>;
}
