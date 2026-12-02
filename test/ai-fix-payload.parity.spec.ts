import { AI_FIX_COMPLETION_JSON_SCHEMA } from '@ai-fix/types';
import { parseAiFixPayload } from '../src/ai/ai-fix-payload.parser';
import { compileSchema } from './schema-validator';

/**
 * Keeps the class-validator rules on AiFixPayload (the runtime gate) aligned with the shared
 * AI_FIX_COMPLETION_JSON_SCHEMA: both must give the same accept/reject verdict for every case.
 */
const validateSchema = compileSchema(AI_FIX_COMPLETION_JSON_SCHEMA);

const VALID = {
  fixedCode: 'const answer = 42;',
  explanation: 'The value was never assigned.',
  rootCause: 'A missing initializer.',
  similarIssues: ['Related off-by-one bug'],
  testSuggestions: ['Assert answer === 42'],
  inferredLanguage: 'typescript',
  disclaimer: 'Review before applying.',
};

function without(key: keyof typeof VALID): Record<string, unknown> {
  const copy: Record<string, unknown> = { ...VALID };
  delete copy[key];
  return copy;
}

const CASES: Array<[string, Record<string, unknown>]> = [
  ['valid', VALID],
  ['null rootCause', { ...VALID, rootCause: null }],
  ['null inferredLanguage and disclaimer', { ...VALID, inferredLanguage: null, disclaimer: null }],
  ['omitted inferredLanguage and disclaimer', without('inferredLanguage')],
  ['extra key', { ...VALID, confidence: 'high' }],
  ['empty arrays', { ...VALID, similarIssues: [], testSuggestions: [] }],
  ['numeric array item', { ...VALID, similarIssues: [1] }],
  ['missing explanation', without('explanation')],
  ['missing rootCause', without('rootCause')],
  ['empty fixedCode', { ...VALID, fixedCode: '' }],
  ['null fixedCode', { ...VALID, fixedCode: null }],
  ['numeric inferredLanguage', { ...VALID, inferredLanguage: 3 }],
  ['string testSuggestions', { ...VALID, testSuggestions: 'add a test' }],
];

async function parserAccepts(payload: Record<string, unknown>): Promise<boolean> {
  return parseAiFixPayload(JSON.stringify(payload)).then(
    () => true,
    () => false,
  );
}

describe('AiFixPayload (class-validator) / AI_FIX_COMPLETION_JSON_SCHEMA (Ajv) parity', () => {
  it.each(CASES)('agrees on: %s', async (_label, payload) => {
    expect(await parserAccepts(payload)).toBe(validateSchema(payload));
  });

  it('the table exercises both verdicts', () => {
    const verdicts = CASES.map(([, payload]) => validateSchema(payload));
    expect(verdicts.filter(Boolean).length).toBeGreaterThanOrEqual(1);
    expect(verdicts.filter((verdict) => !verdict).length).toBeGreaterThanOrEqual(1);
  });
});
