/**
 * A permitted evidence reference.
 *
 * Only metadata is retained: attribution, the original source link and the
 * source timestamp. Source text is never written to the session ledger.
 */
export interface SessionEvidence {
  sourceType: string;
  sourceId?: string;
  url?: string;
  attribution?: string;
  sourceAt?: string;
}

export interface SessionRun {
  id: string;
  createdAt: string;
  verdict: string;
  symbol?: string;
  checks?: Array<{ checkId: string; outcome: string; reason: string }>;
  evidence?: SessionEvidence[];
  explanation?: { status: "not_requested" | "available" | "unavailable"; text?: string };
  pairRegistry?: { version: string; source: "sample fixture" | "Sentry approved registry"; reviewedAt: string };
  freshness?: { state?: string; ageSeconds?: number; fallbackApplied?: string };
}

export const SESSION_RUNS_KEY = "sentry:session-runs";
export const SESSION_RUNS_LIMIT = 50;

function storage(): Storage | null {
  try {
    return typeof sessionStorage === "undefined" ? null : sessionStorage;
  } catch {
    return null;
  }
}

/**
 * Reads the anonymous run ledger held in session storage.
 *
 * Anonymous results are session-only by specification: they are never written
 * to local storage, a cookie, or the server, and they disappear when the
 * browser session ends.
 */
export function readSessionRuns(): SessionRun[] {
  const store = storage();
  if (!store) return [];
  try {
    const raw = store.getItem(SESSION_RUNS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((run): run is SessionRun =>
      typeof run === "object" && run !== null &&
      typeof (run as SessionRun).id === "string" &&
      typeof (run as SessionRun).createdAt === "string" &&
      typeof (run as SessionRun).verdict === "string");
  } catch {
    return [];
  }
}

/** Appends a run to the anonymous ledger, newest first, capped at the limit. */
export function appendSessionRun(run: SessionRun): void {
  const store = storage();
  if (!store) return;
  const next = [run, ...readSessionRuns()].slice(0, SESSION_RUNS_LIMIT);
  try {
    store.setItem(SESSION_RUNS_KEY, JSON.stringify(next));
  } catch {
    /* session storage is optional */
  }
}

/** Removes one run from the anonymous ledger. */
export function removeSessionRun(id: string): boolean {
  const store = storage();
  if (!store) return false;
  const runs = readSessionRuns();
  const next = runs.filter(run => run.id !== id);
  if (next.length === runs.length) return false;
  try {
    store.setItem(SESSION_RUNS_KEY, JSON.stringify(next));
  } catch {
    return false;
  }
  return true;
}

/** Clears the whole anonymous ledger. */
export function clearSessionRuns(): boolean {
  const store = storage();
  if (!store) return false;
  try {
    store.removeItem(SESSION_RUNS_KEY);
  } catch {
    return false;
  }
  return true;
}
