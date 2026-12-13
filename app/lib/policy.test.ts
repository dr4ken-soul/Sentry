import { describe, expect, it } from "vitest";
import { emptyPolicy, samplePolicy } from "./policy";
describe("policy defaults",()=>{ it("keeps all account policy rules disabled until explicitly configured",()=>{ expect(Object.values(emptyPolicy("new").rules).every(r=>!r.enabled)).toBe(true); expect(emptyPolicy("new").evidenceFallback).toBe("HOLD"); }); it("identifies the public fixture policy explicitly",()=>{ expect(samplePolicy.id).toBe("sample-demo-v1"); expect(samplePolicy.name).toContain("sample"); }); });
