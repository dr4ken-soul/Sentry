import { z } from "zod";
import { intentSchema } from "./validation";

/**
 * The shared agent request/response contract.
 *
 * The API endpoint parses incoming requests with these schemas and the
 * Integrate screen derives its examples from them, so the documented example
 * can never drift from the real contract.
 */
export const agentRequestSchema = z.object({
  mode: z.literal("agent"),
  requestId: z.string().min(1).max(128),
  policyId: z.string().min(1),
  intent: intentSchema,
}).strict();

export type AgentRequestBody = z.infer<typeof agentRequestSchema>;

export const agentResponseSchema = z.object({
  verdict: z.enum(["ALLOW", "HOLD", "BLOCK"]),
  checks: z.array(z.object({
    checkId: z.string(),
    outcome: z.enum(["pass", "fail", "unknown", "not_applicable"]),
    reason: z.string(),
  })),
  freshness: z.object({
    state: z.enum(["fresh", "stale", "missing", "partial", "unavailable", "denied", "rate_limited", "incomplete"]),
    observedAt: z.string().optional(),
    ageSeconds: z.number().optional(),
    maxAgeApplied: z.number().optional(),
    fallbackApplied: z.enum(["ALLOW", "HOLD", "BLOCK"]).optional(),
  }),
  evidence: z.array(z.object({
    sourceType: z.string(),
    sourceId: z.string().optional(),
    url: z.string().optional(),
    attribution: z.string().optional(),
    sourceAt: z.string().optional(),
  })),
  explanation: z.object({ status: z.enum(["not_requested", "available", "unavailable"]), text: z.string().optional() }),
  pairRegistry: z.object({
    version: z.string(),
    source: z.enum(["sample fixture", "Sentry approved registry"]),
    reviewedAt: z.string(),
  }),
  runId: z.string(),
  mode: z.literal("agent"),
  ownerId: z.string(),
  policyVersion: z.number(),
  fallbackApplied: z.enum(["ALLOW", "HOLD", "BLOCK"]).optional(),
  sourceStatus: z.string(),
});

export type AgentResponseBody = z.infer<typeof agentResponseSchema>;
