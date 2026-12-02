import { FixResponseSchemaVersion } from './version';

/**
 * The seven content fields of a successful AI fix. Every key is always present on the wire;
 * nullability is explicit and no field is ever `undefined`.
 */
export interface FixResult {
  /**
   * The corrected code snippet.
   *
   * Required and non-empty. Raw source text, never wrapped in markdown fences; render it verbatim
   * in a code block (use {@link FixResult.inferredLanguage} as the syntax-highlight hint).
   */
  fixedCode: string;

  /**
   * Plain-language explanation of what was changed and why, including any assumptions the model
   * made (for example about the language or runtime).
   *
   * Required and non-empty. Plain text; may contain line breaks.
   */
  explanation: string;

  /**
   * Root-cause analysis: the underlying reason the error occurred, as opposed to the symptom.
   *
   * Plain text. `null` means the cause could not be determined; it is never an empty string
   * substitute for "unknown".
   */
  rootCause: string | null;

  /**
   * Related problems or references the user may also hit, one entry per item.
   *
   * Always an array (never `null`). An empty array means no similar issues were identified.
   */
  similarIssues: string[];

  /**
   * Unit-test suggestions for the corrected code, one suggestion per item.
   *
   * Always an array (never `null`). An empty array means no suggestions were produced.
   */
  testSuggestions: string[];

  /**
   * Programming language the model inferred from the snippet, as a lower-case common name such as
   * `"typescript"`, `"python"` or `"c#"`. Intended as the syntax-highlight hint.
   *
   * `null` when the language could not be inferred.
   */
  inferredLanguage: string | null;

  /**
   * Standard verification notice telling the user to review and test the suggestion.
   *
   * Required and non-empty. The server always fills it, falling back to
   * `STANDARD_AI_DISCLAIMER` when the model omits it.
   */
  disclaimer: string;
}

/** Response metadata, populated by the server (never by the AI). */
export interface FixResponseMeta {
  /**
   * Server-generated UUID v4 identifying this request. Always equal to the `X-Correlation-Id`
   * response header; quote it when reporting a problem.
   */
  correlationId: string;

  /** Contract version of this body; always `FIX_RESPONSE_SCHEMA_VERSION` (`"1.0.0"`). */
  schemaVersion: FixResponseSchemaVersion;
}

/**
 * Public `201` body of `POST /api/fix`: the seven {@link FixResult} fields at the top level plus a
 * `meta` object. This is a flat shape, not a `data`/`meta` envelope, and it carries no other keys.
 */
export interface FixResponse extends FixResult {
  /** Server-populated request metadata. */
  meta: FixResponseMeta;
}
