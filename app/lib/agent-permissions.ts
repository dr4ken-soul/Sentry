export type AgentScope = "owned-policies";

export const AGENT_SCOPE: AgentScope = "owned-policies";
export const AGENT_CREDENTIAL_PREFIX = "sentry_live_";

export function agentScopeFromCredential(raw: string): AgentScope | null {
  const marker = raw.lastIndexOf("~");
  if (marker < 0) return null;
  return raw.slice(marker + 1) === AGENT_SCOPE ? AGENT_SCOPE : null;
}

/**
 * The v1 credential contract explicitly grants all policies owned by the issuer.
 * The scope is included in the credential presented to the server and therefore
 * in the credential hash persisted at issuance; it is never inferred from the
 * requested policy.
 */
export function credentialWithScope(raw: string): string {
  return `${raw}~${AGENT_SCOPE}`;
}
