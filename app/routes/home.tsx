import { Form, useActionData, useLoaderData, useNavigation, Link } from "react-router";
import type { Route } from "./+types/home";
import type { EvaluationResult, TradeIntent } from "~/lib/types";
import { livePolicy, samplePolicy } from "~/lib/policy";
import { deriveLiveCentaurState } from "~/components/landing/live-state";

const demo: TradeIntent = {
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

export async function loader(_: Route.LoaderArgs) {
  return deriveLiveCentaurState({
    CENTAUR_ACCESS_TERMS_CONFIRMED: process.env.CENTAUR_ACCESS_TERMS_CONFIRMED,
    OPERATOR_LEGAL_NAME: process.env.OPERATOR_LEGAL_NAME,
    PRIVACY_CONTACT_EMAIL: process.env.PRIVACY_CONTACT_EMAIL,
    OPERATOR_LEGAL_ADDRESS: process.env.OPERATOR_LEGAL_ADDRESS,
    CENTAUR_API_KEY: process.env.CENTAUR_API_KEY,
    CENTAUR_LIVE_ENABLED: process.env.CENTAUR_LIVE_ENABLED,
  }, samplePolicy);
}

type LandingActionData = {
  branch: "sample" | "live";
  result?: EvaluationResult;
  sourceStatus?: string;
  reason?: string;
  fallbackApplied?: "ALLOW" | "HOLD" | "BLOCK";
};

export async function action({ request }: Route.ActionArgs) {
  const contentType = request.headers.get("content-type") ?? "";
  const body = contentType.includes("application/json")
    ? await request.json() as { intent?: unknown; branch?: unknown; policyId?: unknown }
    : Object.fromEntries(await (await request.formData()).entries());
  const intent = typeof body.intent === "string" ? JSON.parse(body.intent) : body.intent ?? demo;
  const branch = body.branch === "live" ? "live" : "sample";
  const policyId = typeof body.policyId === "string" ? body.policyId : body.branch === "live" ? livePolicy.id : samplePolicy.id;
  const expectedPolicyId = branch === "live" ? livePolicy.id : samplePolicy.id;
  if (policyId !== expectedPolicyId) {
    return Response.json({
      branch,
      sourceStatus: "unavailable",
      reason: "The selected policy is not available to this caller.",
    } satisfies LandingActionData, { status: 403 });
  }

  if (branch === "live") {
    const liveState = deriveLiveCentaurState({
      CENTAUR_API_KEY: process.env.CENTAUR_API_KEY,
      CENTAUR_LIVE_ENABLED: process.env.CENTAUR_LIVE_ENABLED,
      CENTAUR_ACCESS_TERMS_CONFIRMED: process.env.CENTAUR_ACCESS_TERMS_CONFIRMED,
      OPERATOR_LEGAL_NAME: process.env.OPERATOR_LEGAL_NAME,
      PRIVACY_CONTACT_EMAIL: process.env.PRIVACY_CONTACT_EMAIL,
      OPERATOR_LEGAL_ADDRESS: process.env.OPERATOR_LEGAL_ADDRESS,
    }, samplePolicy);
    if (!liveState.available) {
      return Response.json({
        branch: "live",
        sourceStatus: "unavailable",
        reason: `Live Centaur is unavailable: ${liveState.missing.join(", ")} missing.`,
        fallbackApplied: liveState.fallback,
      } satisfies LandingActionData, { status: 503 });
    }
  }

  const endpoint = branch === "live" ? "/api/checks/live" : "/api/checks/sample";
  const response = await fetch(new URL(request.url).origin + endpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ intent, policyId }),
  });
  const data = await response.json();
  if (!response.ok) {
    return Response.json({
      branch,
      sourceStatus: data.sourceStatus ?? "unavailable",
      reason: data.reason ?? data.error ?? "Check failed",
      fallbackApplied: data.freshness?.fallbackApplied ?? samplePolicy.evidenceFallback,
    } satisfies LandingActionData, { status: response.status });
  }
  return Response.json({ branch, result: data } satisfies LandingActionData);
}

export default function Home() {
  const liveState = useLoaderData<typeof loader>();
  const data = useActionData<LandingActionData>();
  const nav = useNavigation();
  const sampleResult = data?.branch === "sample" ? data.result : undefined;
  const liveResult = data?.branch === "live" ? data.result : undefined;
  const liveUnavailable = data?.branch === "live" && !liveResult;

  return <>
    <section className="hero">
      <div className="hero-bg"><img src="/assets/hero-image.jpg" alt="" /></div>
      <svg className="hero-linework" viewBox="0 0 800 450" aria-hidden="true">
        <path d="M20 90H180L260 170H420L500 90H780M20 360H160L250 270H430L520 360H780M180 90V360M500 90V360M260 170H540M250 270H530" />
        <circle cx="260" cy="170" r="8" />
        <circle cx="500" cy="270" r="8" />
      </svg>
      <div className="container hero-content">
        <div>
          <span className="eyebrow">SAMPLE DATA · Advisory review only</span>
          <h1>Check the trade before your agent does.</h1>
          <p className="lede">Sentry checks a proposed trade against your policy and available Centaur context. It returns a review for the calling agent. Sentry never places orders.</p>
          <div className="actions">
            <Link to="/check" className="btn">Try the demo</Link>
            <Link to="/integrate" className="btn secondary">Connect an agent</Link>
          </div>
        </div>
        <div className="panel decision-branch">
          <span className="eyebrow">Gate Sequence · SAMPLE DATA</span>
          <div className="gate">
            {[["01", "Intent", "BTC/USD"], ["02", "Evidence", "Synthetic fixture"], ["03", "Policy", "Public sample policy"], ["04", "Verdict", sampleResult?.verdict ?? "Run check"]].map(([n, t, v], i) =>
              <div className="gate-row" key={n}>
                <span className="index">{n}</span>
                <strong>{t}</strong>
                <span className={`status ${i === 3 && sampleResult ? (sampleResult.verdict === "ALLOW" ? "allow" : sampleResult.verdict === "HOLD" ? "hold" : "block") : ""}`}>{v}</span>
              </div>,
            )}
          </div>
          <Form method="post">
            <input type="hidden" name="branch" value="sample" />
            <input type="hidden" name="policyId" value={samplePolicy.id} />
            <input type="hidden" name="intent" value={JSON.stringify(demo)} />
            <button className="btn" disabled={nav.state !== "idle"}>{nav.state !== "idle" ? "Checking" : "Run sample check"}</button>
          </Form>
          {sampleResult && <p className="mono" aria-live="polite">Server result: {sampleResult.verdict}</p>}
        </div>
      </div>
    </section>

    <section className="container" aria-labelledby="live-centaur-heading">
      <div className="panel decision-branch">
        <span className="eyebrow">Gate Sequence · LIVE CENTAUR</span>
        <h2 id="live-centaur-heading">Live Centaur assessment</h2>
        {liveState.available ? <>
          <p>Live access, licence, terms, credentials, and enablement are confirmed on the server. This branch requests live evidence only and never substitutes sample evidence.</p>
          <div className="gate">
            {[["01", "Intent", "BTC/USD"], ["02", "Evidence", "Live Centaur source"], ["03", "Policy", "Public live Centaur policy"], ["04", "Verdict", liveResult?.verdict ?? "Run check"]].map(([n, t, v], i) =>
              <div className="gate-row" key={n}>
                <span className="index">{n}</span>
                <strong>{t}</strong>
                <span className={`status ${i === 3 && liveResult ? (liveResult.verdict === "ALLOW" ? "allow" : liveResult.verdict === "HOLD" ? "hold" : "block") : ""}`}>{v}</span>
              </div>,
            )}
          </div>
          <Form method="post">
            <input type="hidden" name="branch" value="live" />
            <input type="hidden" name="policyId" value={livePolicy.id} />
            <input type="hidden" name="intent" value={JSON.stringify(demo)} />
            <button className="btn" disabled={nav.state !== "idle"}>{nav.state !== "idle" ? "Checking" : "Run live check"}</button>
          </Form>
          {liveResult && <p className="mono" aria-live="polite">Live server result: {liveResult.verdict}</p>}
        </> : <>
          <p role="status">LIVE CENTAUR is unavailable. Required server confirmation is missing: {liveState.missing.join(", ")}. Configured fallback: {liveState.fallback}. No live verdict is shown.</p>
          <button className="btn secondary" type="button" disabled aria-describedby="live-centaur-status">Live check unavailable</button>
        </>}
        {liveUnavailable && <p className="mono" role="status">Source status: {data?.sourceStatus}. {data?.reason} Configured fallback: {data?.fallbackApplied}.</p>}
      </div>
    </section>

    <section className="container" aria-labelledby="evidence-heading">
      <div className="panel">
        <h2 id="evidence-heading">Evidence and provenance</h2>
        <p>Submit an inert FIX Latest NewOrderSingle intent. Sentry validates the intent, evaluates explicit policy rules in order, and attaches freshness and evidence state to the result.</p>
        <p>Sample results use clearly labeled synthetic SAMPLE DATA fixtures. Live results use only permitted Centaur evidence and show its source status, attribution, and freshness. The two branches are never mixed.</p>
      </div>
    </section>

    <section className="container" aria-labelledby="gate-works-heading">
      <div className="panel">
        <h2 id="gate-works-heading">How the gate works</h2>
        <ol className="gate">
          <li><strong>Intent</strong><span>Validate the proposed trade intent.</span></li>
          <li><strong>Evidence</strong><span>Load the correctly labeled sample or permitted live source.</span></li>
          <li><strong>Policy</strong><span>Evaluate the configured checks in their stable order.</span></li>
          <li><strong>Verdict</strong><span>Return ALLOW, HOLD, or BLOCK with reasons and freshness.</span></li>
        </ol>
      </div>
    </section>

    <section className="container" aria-labelledby="advisory-heading">
      <div className="panel">
        <h2 id="advisory-heading">Advisory and security boundary</h2>
        <div className="notice">Sentry provides informational, advisory assessments only. It is not investment advice and does not guarantee safety, suitability, accuracy, or outcomes. Sentry does not place, route, or execute orders and does not hold funds or assets. Assessments depend on the submitted information, configured policy, available source data, and its freshness; results may be incomplete, delayed, or unavailable. The calling agent/operator independently decides whether to act and remains responsible for its decisions.</div>
      </div>
    </section>

    <section className="container" aria-labelledby="closing-heading">
      <div className="panel">
        <h2 id="closing-heading">Review the next trade</h2>
        <p>Start with a clearly labeled sample intent. No account is required for the public demo.</p>
        <div className="actions">
          <Link to="/check" className="btn">Try the demo</Link>
          <Link to="/integrate" className="btn secondary">Connect an agent</Link>
        </div>
      </div>
    </section>
  </>;
}
