import type { EvaluationResult, TradeIntent } from "./types";

export type PendingRunStatus = "pending" | "saved" | "expired";

export interface PendingRunRecord {
  id: string;
  ownerId?: string;
  /** Hash of the anonymous session token; never the raw cookie value. */
  sessionTokenHash?: string;
  result: EvaluationResult;
  intent?: TradeIntent;
  policyVersion?: number;
  fallbackApplied?: string;
  status: PendingRunStatus;
  createdAt: string;
  expiresAt: string;
}

export interface PendingRunMetadata {
  intent?: TradeIntent;
  policyVersion?: number;
  fallbackApplied?: string;
}

export interface CreatePendingRunInput extends PendingRunMetadata {
  ownerId?: string;
  sessionTokenHash?: string;
  result: EvaluationResult;
  expiresAt: string;
}
