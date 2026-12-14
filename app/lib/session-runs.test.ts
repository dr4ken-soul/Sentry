import { beforeEach, describe, expect, it } from "vitest";
import { readSessionRuns, appendSessionRun, removeSessionRun, clearSessionRuns, SESSION_RUNS_KEY } from "./session-runs";

class MemoryStorage {
  private map = new Map<string, string>();
  getItem(key: string) { return this.map.has(key) ? this.map.get(key)! : null; }
  setItem(key: string, value: string) { this.map.set(key, value); }
  removeItem(key: string) { this.map.delete(key); }
  clear() { this.map.clear(); }
  key(index: number) { return Array.from(this.map.keys())[index] ?? null; }
  get length() { return this.map.size; }
}

describe("anonymous session run ledger", () => {
  beforeEach(() => {
    (globalThis as { sessionStorage?: unknown }).sessionStorage = new MemoryStorage();
  });

  it("starts empty", () => {
    expect(readSessionRuns()).toEqual([]);
  });

  it("appends a run and reads it back newest first", () => {
    appendSessionRun({ id: "r1", createdAt: "2026-01-01T00:00:00.000Z", verdict: "ALLOW", symbol: "BTC/USD" });
    appendSessionRun({ id: "r2", createdAt: "2026-01-02T00:00:00.000Z", verdict: "HOLD", symbol: "ETH/USD" });
    const runs = readSessionRuns();
    expect(runs.map(r => r.id)).toEqual(["r2", "r1"]);
  });

  it("caps the ledger so a long session cannot grow without bound", () => {
    for (let i = 0; i < 60; i++) appendSessionRun({ id: `r${i}`, createdAt: new Date().toISOString(), verdict: "ALLOW", symbol: "BTC/USD" });
    expect(readSessionRuns().length).toBeLessThanOrEqual(50);
  });

  it("removes one run and clears all runs", () => {
    appendSessionRun({ id: "r1", createdAt: "2026-01-01T00:00:00.000Z", verdict: "ALLOW", symbol: "BTC/USD" });
    appendSessionRun({ id: "r2", createdAt: "2026-01-02T00:00:00.000Z", verdict: "HOLD", symbol: "ETH/USD" });
    expect(removeSessionRun("r1")).toBe(true);
    expect(readSessionRuns().map(r => r.id)).toEqual(["r2"]);
    expect(clearSessionRuns()).toBe(true);
    expect(readSessionRuns()).toEqual([]);
  });

  it("never persists anonymous runs outside session storage", () => {
    appendSessionRun({ id: "r1", createdAt: "2026-01-01T00:00:00.000Z", verdict: "ALLOW", symbol: "BTC/USD" });
    expect((globalThis as { localStorage?: { length: number } }).localStorage).toBeUndefined();
    expect((globalThis as { sessionStorage: { getItem(k: string): string | null } }).sessionStorage.getItem(SESSION_RUNS_KEY)).toContain("r1");
  });

  it("survives malformed stored data without throwing", () => {
    (globalThis as { sessionStorage: { setItem(k: string, v: string): void } }).sessionStorage.setItem(SESSION_RUNS_KEY, "not json");
    expect(readSessionRuns()).toEqual([]);
  });
});