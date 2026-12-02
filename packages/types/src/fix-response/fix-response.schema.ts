/**
 * Draft-07 JSON Schemas for the fix-response contract, declared `as const` so they can be used both
 * as runtime values (validators, prompt construction) and as types (`FromSchema`). Every property
 * `description` mirrors the JSDoc on the matching interface field.
 *
 * Compile-time tests assert `FromSchema<typeof X_JSON_SCHEMA>` is exactly equal to the hand-written
 * interface, so the schema and the types cannot drift apart silently.
 */

/** UUID v4 (case-insensitive). A `pattern` rather than `format: uuid`, so no ajv-formats is needed. */
const UUID_V4_PATTERN = '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$';

/** Schema of the public `201` body (`FixResponse`). Strict: exactly these eight keys. */
export const FIX_RESPONSE_JSON_SCHEMA = {
  $schema: 'http://json-schema.org/draft-07/schema#',
  $id: 'https://ai-fix.dev/schemas/fix-response/v1.json',
  title: 'FixResponse',
  description:
    'Successful POST /api/fix body: seven content fields plus server metadata. Schema version 1.0.0.',
  type: 'object',
  additionalProperties: false,
  required: [
    'fixedCode',
    'explanation',
    'rootCause',
    'similarIssues',
    'testSuggestions',
    'inferredLanguage',
    'disclaimer',
    'meta',
  ],
  properties: {
    fixedCode: {
      type: 'string',
      minLength: 1,
      description: 'The corrected code snippet as raw source text, never wrapped in markdown fences.',
    },
    explanation: {
      type: 'string',
      minLength: 1,
      description: 'Plain-language explanation of the fix, including any assumptions made.',
    },
    rootCause: {
      type: ['string', 'null'],
      description: 'Underlying cause of the error; null when it could not be determined.',
    },
    similarIssues: {
      type: 'array',
      items: { type: 'string' },
      description: 'Related problems or references, one per item; empty when none were identified.',
    },
    testSuggestions: {
      type: 'array',
      items: { type: 'string' },
      description: 'Unit-test suggestions for the corrected code, one per item; may be empty.',
    },
    inferredLanguage: {
      type: ['string', 'null'],
      description:
        'Lower-case common name of the inferred programming language (e.g. "typescript"), used as the syntax-highlight hint; null when unknown.',
    },
    disclaimer: {
      type: 'string',
      minLength: 1,
      description: 'Standard verification notice; always present and non-empty (filled by the server).',
    },
    meta: {
      type: 'object',
      additionalProperties: false,
      required: ['correlationId', 'schemaVersion'],
      description: 'Server-populated request metadata.',
      properties: {
        correlationId: {
          type: 'string',
          pattern: UUID_V4_PATTERN,
          description: 'Server-generated UUID v4; equal to the X-Correlation-Id response header.',
        },
        schemaVersion: {
          const: '1.0.0',
          description: 'Contract version of this body.',
        },
      },
    },
  },
} as const;

/**
 * Schema of the model's JSON-mode output (`AiFixCompletion`). Tolerant by design: extra keys are
 * allowed and `inferredLanguage` / `disclaimer` are optional and nullable. Each property
 * `description` is the instruction the backend prompt is built from, so keep them imperative and
 * model-readable.
 */
export const AI_FIX_COMPLETION_JSON_SCHEMA = {
  $schema: 'http://json-schema.org/draft-07/schema#',
  $id: 'https://ai-fix.dev/schemas/ai-fix-completion/v1.json',
  title: 'AiFixCompletion',
  description: 'JSON object the model must return in OpenAI JSON mode. Not the public contract.',
  type: 'object',
  required: ['fixedCode', 'explanation', 'rootCause', 'similarIssues', 'testSuggestions'],
  properties: {
    fixedCode: {
      type: 'string',
      minLength: 1,
      description: 'string containing the complete corrected code, without markdown fences',
    },
    explanation: {
      type: 'string',
      minLength: 1,
      description: 'string explaining the fix in plain language, including any assumptions you made',
    },
    rootCause: {
      type: ['string', 'null'],
      description: 'string describing the underlying cause, or null if it cannot be determined',
    },
    similarIssues: {
      type: 'array',
      items: { type: 'string' },
      description: 'array of strings describing related problems (may be empty)',
    },
    testSuggestions: {
      type: 'array',
      items: { type: 'string' },
      description: 'array of strings describing unit tests to add for the corrected code (may be empty)',
    },
    inferredLanguage: {
      type: ['string', 'null'],
      description:
        'lower-case common name of the programming language of the snippet (e.g. "typescript"), or null if unsure',
    },
    disclaimer: {
      type: ['string', 'null'],
      description: 'string reminding the user to review and test AI-generated changes',
    },
  },
} as const;
