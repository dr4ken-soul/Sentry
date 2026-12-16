/** The single authoritative identifier for Sentry's approved FIX profile. */
export const APPROVED_FIX_SCHEMA_ID = "FIX.Latest:NewOrderSingle@JSONv1";

/**
 * Retained only to recognize identifiers in already-stored records.
 * New requests using the obsolete FIX 4.4 label are rejected.
 */
export const LEGACY_FIX_SCHEMA_ID = "FIX.4.4:NewOrderSingle@JSONv1";

export const LEGACY_FIX_SCHEMA_IDS = new Set([LEGACY_FIX_SCHEMA_ID]);
