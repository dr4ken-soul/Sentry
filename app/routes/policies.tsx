import { useEffect, useState } from "react";
import { Link } from "react-router";
import { GoogleSignIn } from "~/components/GoogleSignIn";

type RuleId = "PAIR_ALLOWLIST" | "SIDE_ALLOWLIST" | "ORDER_TYPE_ALLOWLIST" | "MAX_BASE_QTY" | "MAX_LIMIT_NOTIONAL" | "CENTAUR_EVIDENCE_REQUIRED" | "CENTAUR_EVIDENCE_MAX_AGE";
type Rule = { enabled: boolean; allowedPairs?: string[]; allowedSides?: string[]; allowedOrderTypes?: string[]; maxBaseQty?: string; maxLimitNotional?: string; maxAgeSeconds?: number };
type Rules = Record<RuleId, Rule>;
type StoredPolicy = { id: string; policy: { name: string; version: number; evidenceFallback: string; rules: Rules } };

const RULE_IDS: RuleId[] = ["PAIR_ALLOWLIST", "SIDE_ALLOWLIST", "ORDER_TYPE_ALLOWLIST", "MAX_BASE_QTY", "MAX_LIMIT_NOTIONAL", "CENTAUR_EVIDENCE_REQUIRED", "CENTAUR_EVIDENCE_MAX_AGE"];

const RULE_EXPLANATIONS: Record<RuleId, string> = {
  PAIR_ALLOWLIST: "Only explicitly configured canonical BASE/QUOTE pairs may pass this check.",
  SIDE_ALLOWLIST: "Only the configured buy or sell sides may pass this check.",
  ORDER_TYPE_ALLOWLIST: "Only the configured market or limit order types may pass this check.",
  MAX_BASE_QTY: "The proposed base quantity must not exceed the configured maximum.",
  MAX_LIMIT_NOTIONAL: "A directly calculable limit order must not exceed the configured quote notional cap.",
  CENTAUR_EVIDENCE_REQUIRED: "Require permitted Centaur evidence before the configured fallback can apply.",
  CENTAUR_EVIDENCE_MAX_AGE: "Required evidence must be no older than the configured maximum age.",
};

function describeRule(id: RuleId, rule: Rule): string {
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

/**
 * The guided creation flow has three real steps:
 *   1. the policy identity (name and the evidence fallback),
 *   2. selecting and configuring rules,
 *   3. reviewing and saving.
 *
 * The reducer is exported so the step machine is verified independently of
 * the rendering.
 */
export type WizardAction = { type: "next" } | { type: "back" } | { type: "goto"; step: number };
export const WIZARD_STEPS = 3;

export function policyWizardReducer(step: number, action: WizardAction): number {
  if (action.type === "next") return Math.min(WIZARD_STEPS, step + 1);
  if (action.type === "back") return Math.max(1, step - 1);
  return Math.min(WIZARD_STEPS, Math.max(1, action.step));
}

/**
 * The presentational policies screen.
 *
 * The route component below is a thin wrapper, so the wizard can also be
 * rendered directly with a chosen step in a test.
 */
export function PoliciesView({ initialBuilderStep }: { initialBuilderStep?: number } = {}) {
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
  const [dirty, setDirty] = useState(false);
  const [selectedRule, setSelectedRule] = useState<RuleId>("PAIR_ALLOWLIST");
  const [pendingSave, setPendingSave] = useState(false);
  const [builderStep, setBuilderStep] = useState(() => policyWizardReducer(initialBuilderStep ?? 1, { type: "goto", step: initialBuilderStep ?? 1 }));
  const [authenticated, setAuthenticated] = useState(false);

  async function load() {
    const r = await fetch("/api/policies");
    if (r.status === 401) { setAuthenticated(false); setError("Sign in with Google to save policies."); return; }
    if (r.ok) { const d = await r.json(); setPolicies(d.policies); setAuthenticated(true); setError(""); }
  }
  useEffect(() => { void load(); }, []);

  useEffect(() => {
    try {
      const retained = sessionStorage.getItem("sentry:policy-intended-save");
      if (!retained) return;
      const draft = JSON.parse(retained) as { name: string; fallback: string; enabled: Partial<Record<RuleId, boolean>>; pairs: string; sides: string[]; orders: string[]; maxQty: string; maxNotional: string; maxAge: string; editingId: string | null };
      setName(draft.name);
      setFallback(draft.fallback);
      setEnabled(draft.enabled);
      setPairs(draft.pairs);
      setSides(draft.sides);
      setOrders(draft.orders);
      setMaxQty(draft.maxQty);
      setMaxNotional(draft.maxNotional);
      setMaxAge(draft.maxAge);
      setEditingId(draft.editingId);
      setPendingSave(true);
      setDirty(true);
    } catch { /* an invalid retained draft is safely ignored */ }
  }, []);

  useEffect(() => {
    if (!authenticated || !pendingSave) return;
    const form = document.querySelector<HTMLFormElement>("form[data-policy-form]");
    if (!form) return;
    const request = new SubmitEvent("submit", { bubbles: true, cancelable: true });
    form.dispatchEvent(request);
  }, [authenticated, pendingSave]);

  function retainIntendedSave() {
    try {
      sessionStorage.setItem("sentry:policy-intended-save", JSON.stringify({ name, fallback, enabled, pairs, sides, orders, maxQty, maxNotional, maxAge, editingId }));
    } catch { /* storage is optional */ }
    setPendingSave(true);
  }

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
      if (!r.ok) {
        if (r.status === 401) {
          retainIntendedSave();
          setError("Sign in with Google to save this policy. Your draft is retained and the intended save will resume after sign-in.");
        } else {
          setError(d.error ?? "Could not save policy");
        }
        return;
      }
      try { sessionStorage.removeItem("sentry:policy-intended-save"); } catch { /* storage is optional */ }
      setPendingSave(false);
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
    setDirty(false);
    setSelectedRule("PAIR_ALLOWLIST");
  }

  function restorePolicy(policy: StoredPolicy) {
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
    setDirty(false);
    setError("");
  }

  function edit(policy: StoredPolicy) {
    restorePolicy(policy);
    const firstEnabled = RULE_IDS.find(id => policy.policy.rules[id]?.enabled);
    setSelectedRule(firstEnabled ?? "PAIR_ALLOWLIST");
  }

  async function del(id: string) {
    if (!confirm("Delete this policy?")) return;
    const r = await fetch(`/api/policies/${id}`, { method: "DELETE" });
    if (!r.ok) { const d = await r.json().catch(() => ({})); setError(d.error ?? "Could not delete policy"); return; }
    if (editingId === id) resetForm();
    setError("");
    await load();
  }

  function markDirty() { setDirty(true); }
  function toggle(id: RuleId) {
    setEnabled(previous => ({ ...previous, [id]: !previous[id] }));
    markDirty();
  }

  const currentRules = buildRules();
  const selectedEnabled = !!enabled[selectedRule];
  const selectedConfigured = describeRule(selectedRule, currentRules[selectedRule]);

  return <div className="container">
    <div className="page-head">
      <span className="tag">GUIDED CREATION</span>
      <h1>Policies</h1>
      <p>Configure only the rules you want. No numeric threshold or rule is silently pre-enabled; new policies use HOLD for unresolved evidence.</p>
    </div>
    <div className="workbench">
      <section className="panel">
        <h2>{editingId ? `Edit policy · v${editingPolicy?.policy.version ?? 1}` : `Guided builder · Step ${builderStep} of ${WIZARD_STEPS}`}</h2>
        {!editingId && <div className="notice" role="status">Choose one rule, configure its value, then repeat for each additional rule. No rule starts enabled.</div>}
        {editingId && <div className="notice" role="status">Editing an existing policy. Saving creates a new version.</div>}
        {pendingSave && <div className="notice" role="status">
          Sign in with Google to save this policy. Your draft is retained and the intended save will resume after sign-in.{" "}
          <GoogleSignIn callbackPath="/policies" label="Sign in and resume save" />
        </div>}
        {dirty && <div className="notice" role="status">Unsaved changes</div>}
        <form data-policy-form onSubmit={save}>
          {!editingId && builderStep === 1 && <>
            <div className="field">
              <label htmlFor="policy-name">Policy name</label>
              <input id="policy-name" required value={name} onChange={e => { setName(e.target.value); markDirty(); }} />
            </div>
            <div className="field">
              <label htmlFor="fallback">Missing or stale evidence</label>
              <select id="fallback" value={fallback} onChange={e => { setFallback(e.target.value); markDirty(); }}>
                <option>HOLD</option><option>ALLOW</option><option>BLOCK</option>
              </select>
            </div>
            <button type="button" className="btn" onClick={() => setBuilderStep(step => policyWizardReducer(step, { type: "next" }))}>Next: select rules</button>
          </>}

          {editingId && <>
            <div className="field">
              <label htmlFor="policy-name">Policy name</label>
              <input id="policy-name" required value={name} onChange={e => { setName(e.target.value); markDirty(); }} />
            </div>
            <div className="field">
              <label htmlFor="fallback">Missing or stale evidence</label>
              <select id="fallback" value={fallback} onChange={e => { setFallback(e.target.value); markDirty(); }}>
                <option>HOLD</option><option>ALLOW</option><option>BLOCK</option>
              </select>
            </div>
          </>}

          {(!editingId && builderStep >= 2) && <>
          <fieldset>
            <legend>Rule Sheet</legend>
            <p>Select a rule to see its explanation and edit its configured value in context.</p>
            <div className="row-list">
            {RULE_IDS.map(id => {
              const rule = { id };
              return <div className="row-item" key={rule.id}>
                <button type="button" className="btn secondary" aria-current={selectedRule === rule.id ? "true" : undefined} onClick={() => setSelectedRule(rule.id)}>
                  <span className="mono">{rule.id}</span> — {describeRule(rule.id, currentRules[rule.id])}
                </button>
              </div>;
            })}
            </div>
          </fieldset>

          <fieldset>
            <legend>Selected rule</legend>
            <h3 className="mono">{selectedRule}</h3>
            <p>{RULE_EXPLANATIONS[selectedRule]}</p>
            <label className="row-item">
              <span>Enable {selectedRule}</span>
              <input type="checkbox" checked={selectedEnabled} onChange={() => toggle(selectedRule)} />
            </label>
            <p>Configured value: <span className="mono">{selectedConfigured}</span></p>

            {selectedRule === "PAIR_ALLOWLIST" && <div className="field">
              <label htmlFor="pairs">Allowed pairs</label>
              <input id="pairs" required placeholder="BTC/USD, ETH/USD" value={pairs} onChange={e => { setPairs(e.target.value); markDirty(); }} />
            </div>}
            {selectedRule === "SIDE_ALLOWLIST" && <fieldset>
              <legend>Allowed sides</legend>
              <label><input type="checkbox" checked={sides.includes("1")} onChange={e => { setSides(v => e.target.checked ? [...v, "1"] : v.filter(x => x !== "1")); markDirty(); }} /> Buy</label>
              <label><input type="checkbox" checked={sides.includes("2")} onChange={e => { setSides(v => e.target.checked ? [...v, "2"] : v.filter(x => x !== "2")); markDirty(); }} /> Sell</label>
            </fieldset>}
            {selectedRule === "ORDER_TYPE_ALLOWLIST" && <fieldset>
              <legend>Allowed order types</legend>
              <label><input type="checkbox" checked={orders.includes("1")} onChange={e => { setOrders(v => e.target.checked ? [...v, "1"] : v.filter(x => x !== "1")); markDirty(); }} /> Market</label>
              <label><input type="checkbox" checked={orders.includes("2")} onChange={e => { setOrders(v => e.target.checked ? [...v, "2"] : v.filter(x => x !== "2")); markDirty(); }} /> Limit</label>
            </fieldset>}
            {selectedRule === "MAX_BASE_QTY" && <div className="field">
              <label htmlFor="max-qty">Maximum base quantity</label>
              <input id="max-qty" required inputMode="decimal" value={maxQty} onChange={e => { setMaxQty(e.target.value); markDirty(); }} />
            </div>}
            {selectedRule === "MAX_LIMIT_NOTIONAL" && <div className="field">
              <label htmlFor="max-notional">Maximum limit notional</label>
              <input id="max-notional" required inputMode="decimal" value={maxNotional} onChange={e => { setMaxNotional(e.target.value); markDirty(); }} />
            </div>}
            {selectedRule === "CENTAUR_EVIDENCE_REQUIRED" && <p>Configured value: required when enabled.</p>}
            {selectedRule === "CENTAUR_EVIDENCE_MAX_AGE" && <div className="field">
              <label htmlFor="max-age">Maximum evidence age (seconds)</label>
              <input id="max-age" required type="number" min="1" max="31536000" value={maxAge} onChange={e => { setMaxAge(e.target.value); markDirty(); }} />
            </div>}
          </fieldset>
          {!editingId && <button type="button" className="btn secondary" onClick={() => setBuilderStep(step => policyWizardReducer(step, { type: "back" }))}>Back: policy identity</button>}
          </>}

          {(!editingId && builderStep === 3) && <>
            <fieldset>
              <legend>Review</legend>
              <p>Name: <span className="mono">{name || "(not set)"}</span></p>
              <p>Missing or stale evidence: <span className="mono">{fallback}</span></p>
              <ul className="rule-summary">
                {RULE_IDS.filter(id => currentRules[id]?.enabled).map(id => (
                  <li key={id}><span className="mono">{id}</span> — {describeRule(id, currentRules[id])}</li>
                ))}
              </ul>
              {!RULE_IDS.some(id => currentRules[id]?.enabled) && <p>No rule is enabled. The policy will hold every unresolved check.</p>}
            </fieldset>
          </>}

          {(!editingId && builderStep < 3) ? (
            <button type="button" className="btn" onClick={() => setBuilderStep(step => policyWizardReducer(step, { type: "next" }))}>
              {builderStep === 1 ? "Next: select rules" : "Next: review and save"}
            </button>
          ) : (
            <button className="btn" disabled={saving}>{saving ? "Saving…" : editingId ? "Save new version" : "Create policy"}</button>
          )}
          {editingId && <button type="button" className="btn secondary" onClick={() => editingPolicy && restorePolicy(editingPolicy)}>Cancel edit</button>}
          {!editingId && builderStep === 3 && <button type="button" className="btn secondary" onClick={() => setBuilderStep(step => policyWizardReducer(step, { type: "back" }))}>Back: configure rules</button>}
        </form>
      </section>

      <section className="panel">
        <h2>Saved policy Rule Sheets</h2>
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

export default function Policies() {
  return <PoliciesView />;
}
