import { describe, expect, it } from "vitest";
import { emptyPolicy, livePolicy, samplePolicy } from "./policy";

describe("policy defaults",()=>{ it("keeps all account policy rules disabled until explicitly configured",()=>{ expect(Object.values(emptyPolicy("new").rules).every(r=>!r.enabled)).toBe(true); expect(emptyPolicy("new").evidenceFallback).toBe("HOLD"); }); it("identifies the public sample policy explicitly",()=>{ expect(samplePolicy.id).toBe("sample-demo-v1"); expect(samplePolicy.name).toBe("Public sample policy"); }); it("provides a distinct public policy for live Centaur assessments",()=>{ expect(livePolicy.id).toBe("live-centaur-v1"); expect(livePolicy.name).toBe("Public live Centaur policy"); expect(livePolicy.id).not.toBe(samplePolicy.id); }); });
