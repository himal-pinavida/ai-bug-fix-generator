import { FIX_RESPONSE_JSON_SCHEMA, FixResponse, STANDARD_AI_DISCLAIMER } from '../src';
import { compileSchema } from './ajv-support';

const validate = compileSchema(FIX_RESPONSE_JSON_SCHEMA);

function canonical(): FixResponse {
  return {
    fixedCode: 'function add(a, b) {\n  return a + b;\n}',
    explanation: 'The operator subtracted instead of adding.',
    rootCause: 'Wrong arithmetic operator.',
    similarIssues: ['Related subtraction/division mistakes'],
    testSuggestions: ['Assert add(1, 2) === 3'],
    inferredLanguage: 'javascript',
    disclaimer: STANDARD_AI_DISCLAIMER,
    meta: { correlationId: '4c2b85e0-72a1-4cc4-be7a-1f8c6f1f6b6a', schemaVersion: '1.0.0' },
  };
}

/** Clone into a loosely-typed record so tests can corrupt individual keys. */
function mutable(): Record<string, unknown> {
  return JSON.parse(JSON.stringify(canonical())) as Record<string, unknown>;
}

describe('FIX_RESPONSE_JSON_SCHEMA', () => {
  it('accepts the canonical response', () => {
    expect(validate(canonical())).toBe(true);
  });

  it('accepts null rootCause, null inferredLanguage and empty arrays', () => {
    const body = { ...canonical(), rootCause: null, inferredLanguage: null, similarIssues: [], testSuggestions: [] };
    expect(validate(body)).toBe(true);
  });

  it('requires exactly the seven content fields plus meta', () => {
    expect([...FIX_RESPONSE_JSON_SCHEMA.required].sort()).toEqual([
      'disclaimer',
      'explanation',
      'fixedCode',
      'inferredLanguage',
      'meta',
      'rootCause',
      'similarIssues',
      'testSuggestions',
    ]);
    // Every declared property is required: nothing is silently optional on the public contract.
    expect(Object.keys(FIX_RESPONSE_JSON_SCHEMA.properties).sort()).toEqual(
      [...FIX_RESPONSE_JSON_SCHEMA.required].sort(),
    );
  });

  // Derived from the schema itself, so a key dropped from `required` stops being enforced here
  // AND fails the exact-list assertion above.
  it.each([...FIX_RESPONSE_JSON_SCHEMA.required])('rejects a body without %s', (key) => {
    const body = mutable();
    delete body[key];
    expect(validate(body)).toBe(false);
  });

  it.each(['fixedCode', 'explanation', 'disclaimer'])('rejects null %s (not nullable)', (key) => {
    expect(validate({ ...mutable(), [key]: null })).toBe(false);
  });

  it.each(['rootCause', 'inferredLanguage'])('accepts null %s (nullable)', (key) => {
    expect(validate({ ...mutable(), [key]: null })).toBe(true);
  });

  it.each([
    ['a non-string similarIssues item', { similarIssues: [1] }],
    ['a non-string testSuggestions item', { testSuggestions: [true] }],
    ['null similarIssues', { similarIssues: null }],
    ['an extra top-level key', { data: {} }],
    ['an empty fixedCode', { fixedCode: '' }],
    ['an empty disclaimer', { disclaimer: '' }],
    ['a numeric rootCause', { rootCause: 42 }],
  ])('rejects %s', (_label, patch) => {
    expect(validate({ ...mutable(), ...patch })).toBe(false);
  });

  it.each([
    ['a wrong schemaVersion', { schemaVersion: '2.0.0' }],
    ['a non-UUID correlationId', { correlationId: 'not-a-uuid' }],
    ['a UUID v1 correlationId', { correlationId: '4c2b85e0-72a1-1cc4-be7a-1f8c6f1f6b6a' }],
    ['an extra meta key', { requestId: 'x' }],
  ])('rejects meta with %s', (_label, patch) => {
    const body = mutable();
    body.meta = { ...(body.meta as object), ...patch };
    expect(validate(body)).toBe(false);
  });

  it('documents every property, including meta properties', () => {
    const properties = { ...FIX_RESPONSE_JSON_SCHEMA.properties, ...FIX_RESPONSE_JSON_SCHEMA.properties.meta.properties };
    for (const [key, property] of Object.entries(properties)) {
      expect({ key, description: property.description.trim().length > 0 }).toEqual({ key, description: true });
    }
  });
});
