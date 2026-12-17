import { resolveCentaurAccess } from "~/lib/centaur-access";
import { APPROVED_PAIR_REGISTRY, resolveApprovedPairRegistry } from "~/lib/approved-pair-registry";
import { useEffect, useState } from "react";
import { useLoaderData, useSearchParams } from "react-router";
import type { Route } from "./+types/sources";
import { resolveCentaurEvidence, sanitizeCentaurText } from "~/lib/centaur";
import { CentaurClient } from "~/lib/centaur-client";
import { ownerIdFromSession } from "~/lib/session.server";
import { repository } from "~/lib/persistence";
import { centaurStatusLabel, type LiveState } from "./sources-view";

type SourceReference = {
  sourceType: string;
  sourceId?: string;
  url?: string;
  attribution?: string;
  sourceAt?: string;
};

type Candidate = {
  symbol: string;
  exchangeId: string;
  observedAt?: string;
  fetchedAt: string;
  status: string;
  source: "coingecko";
};

/**
 * The Sources page is an evidence ledger, not a provider status card.
 *
 * Centaur references and their permitted, sanitized message content are read
 * on demand. The Sentry registry and provider candidates are kept in separate
 * configuration sections and are never presented as trade evidence.
 */
export async function loader({ request }: Route.LoaderArgs) {
  // The evidence ledger uses the SAME gate as the Check live endpoint and the
  // landing live branch, so the three surfaces can never disagree about
  // whether live evidence may be used.
  const liveAccess = resolveCentaurAccess(process.env);
  const liveEnabled = liveAccess.allowed;
  const liveModeEnabled = process.env.CENTAUR_LIVE_ENABLED === "true";
  const approvedRegistry = resolveApprovedPairRegistry();
  const registryProvenance = approvedRegistry
    ? { version: approvedRegistry.version, reviewedAt: approvedRegistry.reviewedAt, reviewStatus: "approved", source: approvedRegistry.source }
    : { version: "unavailable", reviewedAt: undefined, reviewStatus: "unavailable", source: "unavailable" };
  const registryPairs = [...APPROVED_PAIR_REGISTRY.pairs];
  const apiKey = process.env.CENTAUR_API_KEY ?? "";
  const owner = await ownerIdFromSession(request);
  const candidates: Candidate[] = owner ? await repository.listPairCandidates(owner) : [];
  const requestedSource = new URL(request.url).searchParams.get("source");
  const requestedPair = new URL(request.url).searchParams.get("pair");
  // The ledger is scoped to the pair that produced the evidence. With no
  // explicit selection it defaults to the first pair in the maintained
  // approved registry, so the page is useful without a query parameter.
  const normalizedPair = requestedPair?.trim().toUpperCase() || APPROVED_PAIR_REGISTRY.pairs[0] || null;
  const asset = normalizedPair?.split("/")[0] || null;
  const scope = { pair: normalizedPair, asset };

  if (!liveEnabled) {
    return {
      state: "unavailable" as LiveState,
      label: `Live evidence is unavailable — ${liveAccess.missing.join(", ")} missing`,
      observedAt: undefined,
      references: [] as SourceReference[],
      selectedContent: undefined,
      liveEnabled,
      liveModeEnabled,
      scope,
      scopePairs: registryPairs,
      candidates,
      registry: registryProvenance,
    };
  }

  try {
    const evidence = await resolveCentaurEvidence({ apiKey, liveEnabled: true, assetRef: asset ?? undefined });
    const references = evidence.references ?? [];
    let selectedContent: string | undefined;
    if (requestedSource) {
      const client = new CentaurClient({ apiKey });
      const messages = await client.listAllMessages({ ids: [requestedSource], limit: 200 }, { maxPages: 1 });
      const text = messages.items[0]?.source?.preview?.text;
      selectedContent = text ? sanitizeCentaurText(text) : undefined;
    }
    return {
      state: evidence.state,
      label: centaurStatusLabel(evidence.state),
      observedAt: evidence.observedAt,
      references,
      selectedContent,
      liveEnabled,
      liveModeEnabled,
      scope,
      scopePairs: registryPairs,
      candidates,
      registry: registryProvenance,
    };
  } catch {
    return {
      state: "unavailable" as LiveState,
      label: centaurStatusLabel("unavailable"),
      observedAt: undefined,
      references: [] as SourceReference[],
      selectedContent: undefined,
      liveEnabled,
      liveModeEnabled,
      scope,
      scopePairs: registryPairs,
      candidates,
      registry: registryProvenance,
    };
  }
}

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

export default function Sources() {
  const { state, label, observedAt, references, selectedContent, liveEnabled, liveModeEnabled, candidates, registry, scope, scopePairs } = useLoaderData<typeof loader>();
  const [searchParams, setSearchParams] = useSearchParams();
  const mobile = useMobile();
  const selectedId = searchParams.get("source");
  const selected = references.find(reference => reference.sourceId === selectedId);
  const originatingRun = searchParams.get("run");
  // The originating run is either an anonymous session run selected in the
  // Runs list, or a durable saved run opened on its own detail route. The
  // kind is carried alongside the id so the link resolves in both cases.
  const originatingRunKind = searchParams.get("runKind") === "saved" ? "saved" : "session";

  function selectSource(id: string) {
    const next = new URLSearchParams(searchParams);
    next.set("source", id);
    setSearchParams(next);
  }

  function selectScope(pair: string) {
    const next = new URLSearchParams(searchParams);
    next.set("pair", pair);
    next.delete("source");
    setSearchParams(next);
  }

  function backToList() {
    const next = new URLSearchParams(searchParams);
    next.delete("source");
    setSearchParams(next);
  }

  const list = <section className="panel" aria-label="Source list">
    <span className={`tag ${state === "present" ? "" : "unavailable"}`}>LIVE CENTAUR</span>
    <h2>{label}</h2>
    <ul className="rule-summary">
      <li>State: <span className="mono">{state}</span></li>
      <li>Attributed references: {references.length}</li>
      <li>Last observation: {observedAt ? <span className="mono">{observedAt}</span> : "—"}</li>
      <li>Live mode: {liveModeEnabled ? "enabled" : "disabled"}</li>
      <li>Live access: {liveEnabled ? "available" : "unavailable"}</li>
      <li>Evidence scope: <span className="mono">{scope?.pair ?? "—"}</span></li>
    </ul>
    {scopePairs?.length ? (
      <div className="field">
        <label htmlFor="source-scope">Evidence scope</label>
        <select id="source-scope" value={scope?.pair ?? scopePairs[0]} onChange={event => selectScope(event.target.value)}>
          {scopePairs.map(pair => <option key={pair} value={pair}>{pair}</option>)}
        </select>
      </div>
    ) : null}
    <div className="row-list">
      {references.map((reference, index) => <div className="source-row" key={reference.sourceId ?? `${reference.sourceType}-${index}`}>
        <button type="button" className="btn secondary source-row-action" onClick={() => reference.sourceId && selectSource(reference.sourceId)}>
          <span className="mono">{reference.sourceType} · {reference.sourceId ?? "—"}</span>
        </button>
        <div className="source-row-meta">
          <span>{reference.attribution ?? "—"}</span>
          <span className="mono">{reference.sourceAt ?? "—"}</span>
        </div>
      </div>)}
    </div>
    {!references.length && <p>No permitted source references are currently available. No stale source text is shown.</p>}
  </section>;

  const detail = <section className="panel" aria-label="Source detail">
    {mobile && selectedId && <button className="btn secondary" onClick={backToList}>Back to list</button>}
    <h2>Source detail</h2>
    {selected ? <>
      <p className="mono">{selected.sourceId}</p>
      <p>Attribution: {selected.attribution ?? "—"}</p>
      <p>Source time: <span className="mono">{selected.sourceAt ?? "—"}</span></p>
      {selectedContent ? <p>{selectedContent}</p> : <p role="status">Source content is unavailable, removed, or not permitted. The attribution and original link remain visible.</p>}
      {selected.url && <p><a href={selected.url} rel="noreferrer" target="_blank">Original source</a></p>}
      {originatingRun && <p><a href={originatingRunKind === "saved"
        ? `/runs/${encodeURIComponent(originatingRun)}`
        : `/runs?run=${encodeURIComponent(originatingRun)}`}>Back to originating run</a></p>}
    </> : <p>Select a permitted source reference to inspect its sanitized content and provenance.</p>}
  </section>;

  return <div className="container">
    <div className="page-head">
      <span className="tag">EVIDENCE LEDGER</span>
      <h1>Sources</h1>
      <p>Permitted evidence is fetched on demand, sanitized, attributed, and never cached as durable source text.</p>
    </div>
    <div className="workbench">
      {(!mobile || !selectedId) && list}
      {(!mobile || Boolean(selectedId)) && detail}
      <section className="panel">
        <span className="tag">CONFIGURATION</span>
        <h2>Sentry pair-registry provenance</h2>
        <p>This is Sentry configuration data used by pair checks, not Centaur trade evidence.</p>
        <ul className="rule-summary">
          <li>Pair-registry version: <span className="mono">{registry.version}</span></li>
          <li>Review status: <span className="mono">{registry.reviewStatus}</span></li>
          <li>Reviewed at: <span className="mono">{registry.reviewedAt ?? "—"}</span></li>
          <li>Approved pairs: <span className="mono">{(scopePairs ?? []).join(", ") || "—"}</span></li>
        </ul>
      </section>
      <section className="panel">
        <span className="tag">CANDIDATE SOURCE</span>
        <h2>CoinGecko pair candidates</h2>
        <p>Provider-derived candidates are attributed to <a href="https://www.coingecko.com/" rel="noreferrer" target="_blank">CoinGecko</a> and labeled as candidate data. Candidate data is not proof of venue availability or trade safety.</p>
        {candidates.length ? <ul className="rule-summary">{candidates.map(candidate => <li key={`${candidate.symbol}-${candidate.exchangeId}`}>
          <span className="mono">{candidate.symbol} · {candidate.exchangeId}</span> · {candidate.status} · observed {candidate.observedAt ?? candidate.fetchedAt} · source: CoinGecko
        </li>)}</ul> : <p>No provider-derived candidate data is currently shown.</p>}
      </section>
      <section className="panel">
        <span className="tag">SAMPLE DATA</span>
        <h2>Synthetic sample evidence</h2>
        <p>The public demo uses one isolated Sentry-authored fixture, labeled SAMPLE DATA. It is never substituted into the LIVE CENTAUR path.</p>
      </section>
    </div>
  </div>;
}
