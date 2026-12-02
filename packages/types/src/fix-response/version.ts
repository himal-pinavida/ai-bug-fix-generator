/**
 * Version of the public fix-response contract (`FixResponse` / `FIX_RESPONSE_JSON_SCHEMA`).
 *
 * Emitted on every success body as `meta.schemaVersion` and kept equal to this package's `version`
 * (a test enforces the equality). Semantic versioning applies:
 * - patch: documentation-only change;
 * - minor: additive, optional field;
 * - major: a field is removed, renamed or retyped, or its nullability changes. A major bump also
 *   changes the schema `$id` (`.../fix-response/vN`).
 */
export const FIX_RESPONSE_SCHEMA_VERSION = '1.0.0' as const;

/** Literal type of {@link FIX_RESPONSE_SCHEMA_VERSION}. */
export type FixResponseSchemaVersion = typeof FIX_RESPONSE_SCHEMA_VERSION;
