import { useEffect, useState } from "react";
import { Link } from "react-router";

type RuleId = "PAIR_ALLOWLIST" | "SIDE_ALLOWLIST" | "ORDER_TYPE_ALLOWLIST" | "MAX_BASE_QTY" | "MAX_LIMIT_NOTIONAL" | "CENTAUR_EVIDENCE_REQUIRED" | "CENTAUR_EVIDENCE_MAX_AGE";
type Rules = Record<RuleId, { enabled: boolean; allowedPairs?: string[]; allowedSides?: string[]; allowedOrderTypes?: string[]; maxBaseQty?: string; maxLimitNotional?: string; maxAgeSeconds?: number }>;
type StoredPolicy = { id: string; policy: { name: string; version: number; evidenceFallback: string; rules: Rules } };

const RULE_IDS: RuleId[] = ["PAIR_ALLOWLIST", "SIDE_ALLOWLIST", "ORDER_TYPE_ALLOWLIST", "MAX_BASE_QTY", "MAX_LIMIT_NOTIONAL", "CENTAUR_EVIDENCE_REQUIRED", "CENTAUR_EVIDENCE_MAX_AGE"];

function describeRule(id: RuleId, rule: Rules[RuleId]): string {
  if (!rule.enabled) return "disabled";
  switch (id) {
    case "PAIR_ALLOWLIST": return `pairs: ${(rule.allowedPairs ?? []).join(", ") || "—"}`;
    case "SIDE_ALLOWLIST": return `sides: ${(rule.allowedSides ?? []).map(s => s === "1" ? "Buy" : "Sell").join(", ") || "—"}`;
    case "ORDER_TYPE_ALLOWLIST": return `order types: ${(rule.allowedOrderTypes ?? []).map(o => o === "1" ? "Market" : "Limit").join(", ") || "—"}`;
    case "MAX_BASE_QTY": return `max base qty: ${rule.maxBaseQty ?? "—"}`;
    case "MAX_LIMIT_NOTIONAL": return `max limit notional: ${rule.maxLimitNotional ?? "—"}`;
    case "CENTAUR_EVIDENCE_REQUIRED": return "evidence required";
    case "CENTAUR_EVIDENCE_MAX_AGE": return `max evidence age: ${rule.maxAgeSeconds ?? "—"}s`;
  }
}

export default function Policies() {
  const [name, setName] = useState("");
  const [fallback, setFallback] = useState("HOLD");
  const [enabled, setEnabled] = useState<Partial<Record<RuleId, boolean>>>({});
  const [pairs, setPairs] = useState("");
  const [sides, setSides] = useState<string[]>([]);
  const [orders, setOrders] = useState<string[]>([]);
  const [maxQty, setMaxQty] = useState("");
  const [maxNotional, setMaxNotional] = useState("");
  const [maxAge, setMaxAge] = useState("");
  const [policies, setPolicies] = useState<StoredPolicy[]>([]);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    const r = await fetch("/api/policies");
    if (r.status === 401) { setError("Sign in with Google to save policies."); return; }
    if (r.ok) { const d = await r.json(); setPolicies(d.policies); setError(""); }
  }
  useEffect(() => { void load(); }, []);

  function buildRules(): Rules {
    return {
      PAIR_ALLOWLIST: { enabled: !!enabled.PAIR_ALLOWLIST, allowedPairs: pairs.split(/[,\s]+/).filter(Boolean).map(x => x.toUpperCase()) },
      SIDE_ALLOWLIST: { enabled: !!enabled.SIDE_ALLOWLIST, allowedSides: sides as ("1" | "2")[] },
      ORDER_TYPE_ALLOWLIST: { enabled: !!enabled.ORDER_TYPE_ALLOWLIST, allowedOrderTypes: orders as ("1" | "2")[] },
      MAX_BASE_QTY: { enabled: !!enabled.MAX_BASE_QTY, maxBaseQty: maxQty || undefined },
      MAX_LIMIT_NOTIONAL: { enabled: !!enabled.MAX_LIMIT_NOTIONAL, maxLimitNotional: maxNotional || undefined },
      CENTAUR_EVIDENCE_REQUIRED: { enabled: !!enabled.CENTAUR_EVIDENCE_REQUIRED },
      CENTAUR_EVIDENCE_MAX_AGE: { enabled: !!enabled.CENTAUR_EVIDENCE_MAX_AGE, maxAgeSeconds: maxAge ? Number(maxAge) : undefined },
    };
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    const rules = buildRules();
    const payload = { policy: { id: editingId ?? crypto.randomUUID(), version: editingPolicy?.policy.version ?? 1, name, evidenceFallback: fallback, rules } };
    try {
      const r = editingId
        ? await fetch(`/api/policies/${editingId}`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) })
        : await fetch("/api/policies", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setError(d.error ?? "Could not save policy"); return; }
      resetForm();
      await load();
    } catch {
      setError("Could not save policy. Check the connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  const editingPolicy = policies.find(p => p.id === editingId);

  function resetForm() {
    setEditingId(null);
    setName("");
    setFallback("HOLD");
    setEnabled({});
    setPairs("");
    setSides([]);
    setOrders([]);
    setMaxQty("");
    setMaxNotional("");
    setMaxAge("");
  }

  function edit(policy: StoredPolicy) {
    setEditingId(policy.id);
    setName(policy.policy.name);
    setFallback(policy.policy.evidenceFallback);
    setEnabled(Object.fromEntries(RULE_IDS.map(id => [id, !!policy.policy.rules[id]?.enabled])));
    setPairs((policy.policy.rules.PAIR_ALLOWLIST?.allowedPairs ?? []).join(", "));
    setSides(policy.policy.rules.SIDE_ALLOWLIST?.allowedSides ?? []);
    setOrders(policy.policy.rules.ORDER_TYPE_ALLOWLIST?.allowedOrderTypes ?? []);
    setMaxQty(policy.policy.rules.MAX_BASE_QTY?.maxBaseQty ?? "");
    setMaxNotional(policy.policy.rules.MAX_LIMIT_NOTIONAL?.maxLimitNotional ?? "");
    setMaxAge(policy.policy.rules.CENTAUR_EVIDENCE_MAX_AGE?.maxAgeSeconds ? String(policy.policy.rules.CENTAUR_EVIDENCE_MAX_AGE.maxAgeSeconds) : "");
    setError("");
  }

  async function del(id: string) {
    if (!confirm("Delete this policy?")) return;
    const r = await fetch(`/api/policies/${id}`, { method: "DELETE" });
    if (!r.ok) { const d = await r.json().catch(() => ({})); setError(d.error ?? "Could not delete policy"); return; }
    if (editingId === id) resetForm();
    setError("");
    await load();
  }

  const toggle = (id: RuleId) => setEnabled(p => ({ ...p, [id]: !p[id] }));

  return <div className="container">
    <div className="page-head"><span className="tag">GUIDED CREATION</span><h1>Policies</h1><p>Configure only the rules you want. No numeric threshold or rule is silently pre-enabled; new policies use HOLD for unresolved evidence.</p></div>
    <div className="workbench">
      <section className="panel">
        <h2>{editingId ? `Edit policy · v${editingPolicy?.policy.version ?? 1}` : "Create policy"}</h2>
        {editingId && <div className="notice" role="status">Editing an existing policy. Saving creates a new version.</div>}
        <form onSubmit={save}>
          <div className="field"><label htmlFor="policy-name">Policy name</label><input id="policy-name" required value={name} onChange={e => setName(e.target.value)} /></div>
          <div className="field"><label htmlFor="fallback">Missing or stale evidence</label><select id="fallback" value={fallback} onChange={e => setFallback(e.target.value)}><option>HOLD</option><option>ALLOW</option><option>BLOCK</option></select></div>
          <div className="rule-list">
            <label className="row-item"><span className="mono">PAIR_ALLOWLIST</span><input type="checkbox" checked={!!enabled.PAIR_ALLOWLIST} onChange={() => toggle("PAIR_ALLOWLIST")} /></label>
            {enabled.PAIR_ALLOWLIST && <div className="field"><label htmlFor="pairs">Allowed pairs</label><input id="pairs" required placeholder="BTC/USD, ETH/USD" value={pairs} onChange={e => setPairs(e.target.value)} /></div>}

            <label className="row-item"><span className="mono">SIDE_ALLOWLIST</span><input type="checkbox" checked={!!enabled.SIDE_ALLOWLIST} onChange={() => toggle("SIDE_ALLOWLIST")} /></label>
            {enabled.SIDE_ALLOWLIST && <fieldset><legend>Allowed sides</legend><label><input type="checkbox" checked={sides.includes("1")} onChange={e => setSides(v => e.target.checked ? [...v, "1"] : v.filter(x => x !== "1"))} /> Buy</label><label><input type="checkbox" checked={sides.includes("2")} onChange={e => setSides(v => e.target.checked ? [...v, "2"] : v.filter(x => x !== "2"))} /> Sell</label></fieldset>}

            <label className="row-item"><span className="mono">ORDER_TYPE_ALLOWLIST</span><input type="checkbox" checked={!!enabled.ORDER_TYPE_ALLOWLIST} onChange={() => toggle("ORDER_TYPE_ALLOWLIST")} /></label>
            {enabled.ORDER_TYPE_ALLOWLIST && <fieldset><legend>Allowed order types</legend><label><input type="checkbox" checked={orders.includes("1")} onChange={e => setOrders(v => e.target.checked ? [...v, "1"] : v.filter(x => x !== "1"))} /> Market</label><label><input type="checkbox" checked={orders.includes("2")} onChange={e => setOrders(v => e.target.checked ? [...v, "2"] : v.filter(x => x !== "2"))} /> Limit</label></fieldset>}

            <label className="row-item"><span className="mono">MAX_BASE_QTY</span><input type="checkbox" checked={!!enabled.MAX_BASE_QTY} onChange={() => toggle("MAX_BASE_QTY")} /></label>
            {enabled.MAX_BASE_QTY && <div className="field"><label htmlFor="max-qty">Maximum base quantity</label><input id="max-qty" required inputMode="decimal" value={maxQty} onChange={e => setMaxQty(e.target.value)} /></div>}

            <label className="row-item"><span className="mono">MAX_LIMIT_NOTIONAL</span><input type="checkbox" checked={!!enabled.MAX_LIMIT_NOTIONAL} onChange={() => toggle("MAX_LIMIT_NOTIONAL")} /></label>
            {enabled.MAX_LIMIT_NOTIONAL && <div className="field"><label htmlFor="max-notional">Maximum limit notional</label><input id="max-notional" required inputMode="decimal" value={maxNotional} onChange={e => setMaxNotional(e.target.value)} /></div>}

            <label className="row-item"><span className="mono">CENTAUR_EVIDENCE_REQUIRED</span><input type="checkbox" checked={!!enabled.CENTAUR_EVIDENCE_REQUIRED} onChange={() => toggle("CENTAUR_EVIDENCE_REQUIRED")} /></label>

            <label className="row-item"><span className="mono">CENTAUR_EVIDENCE_MAX_AGE</span><input type="checkbox" checked={!!enabled.CENTAUR_EVIDENCE_MAX_AGE} onChange={() => toggle("CENTAUR_EVIDENCE_MAX_AGE")} /></label>
            {enabled.CENTAUR_EVIDENCE_MAX_AGE && <div className="field"><label htmlFor="max-age">Maximum evidence age (seconds)</label><input id="max-age" required type="number" min="1" max="31536000" value={maxAge} onChange={e => setMaxAge(e.target.value)} /></div>}
          </div>
          <button className="btn" disabled={saving}>{saving ? "Saving…" : editingId ? "Save new version" : "Create policy"}</button>
          {editingId && <button type="button" className="btn secondary" onClick={resetForm}>Cancel edit</button>}
        </form>
      </section>

      <section className="panel">
        <h2>Rule Sheet</h2>
        {error && <div className="notice error" role="alert">{error}</div>}
        <div className="row-list">
          {policies.map(p => <div className="row-item" key={p.id}>
            <span>{p.policy.name} · v{p.policy.version} · fallback {p.policy.evidenceFallback}</span>
            <button className="btn secondary" onClick={() => edit(p)}>Edit</button>
            <button className="btn secondary" onClick={() => del(p.id)}>Delete</button>
            <ul className="rule-summary">
              {RULE_IDS.map(id => <li key={id}><span className="mono">{id}</span> — {describeRule(id, p.policy.rules[id] ?? { enabled: false })}</li>)}
            </ul>
          </div>)}
        </div>
        {!policies.length && !error && <p>No saved policies.</p>}
        <p><Link to="/check">Run a sample assessment</Link> to see a verdict with these rules.</p>
      </section>
    </div>
  </div>;
}
