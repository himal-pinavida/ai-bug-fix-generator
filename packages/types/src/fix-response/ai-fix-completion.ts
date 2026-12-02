/**
 * Provider-side shape: the JSON object the model returns in OpenAI JSON mode
 * (`response_format: { type: 'json_object' }`), after `JSON.parse` of
 * `choices[0].message.content`.
 *
 * This is NOT the public contract; the server validates it and maps it to `FixResponse`.
 * It is deliberately more tolerant than `FixResponse`: `inferredLanguage` and `disclaimer` may be
 * omitted or `null` (the server normalises them), and extra keys are ignored.
 */
export interface AiFixCompletion {
  /** Corrected code as raw source text, without markdown fences. Required, non-empty. */
  fixedCode: string;

  /** Plain-language explanation of the fix, including any assumptions made. Required, non-empty. */
  explanation: string;

  /** Underlying cause of the error, or `null` when it cannot be determined. */
  rootCause: string | null;

  /** Related problems or references, one per item; may be empty. */
  similarIssues: string[];

  /** Unit-test suggestions for the corrected code, one per item; may be empty. */
  testSuggestions: string[];

  /**
   * Lower-case common name of the inferred language, or `null`/omitted when unsure.
   * The server normalises a missing or blank value to `null`.
   */
  inferredLanguage?: string | null;

  /**
   * Reminder to review AI-generated changes. Optional; the server substitutes
   * `STANDARD_AI_DISCLAIMER` when missing or blank.
   */
  disclaimer?: string | null;
}
