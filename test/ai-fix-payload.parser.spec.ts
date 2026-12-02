import { STANDARD_AI_DISCLAIMER } from '@ai-fix/types';
import { parseAiFixPayload } from '../src/ai/ai-fix-payload.parser';
import { AiProviderError } from '../src/errors/ai-provider.error';
import { makeAiFixPayload } from './doubles';

const payloadJson = JSON.stringify(makeAiFixPayload());

function withPatch(patch: Record<string, unknown>): string {
  return JSON.stringify({ ...makeAiFixPayload(), ...patch });
}

describe('parseAiFixPayload', () => {
  it('accepts clean JSON and preserves every field', async () => {
    const parsed = await parseAiFixPayload(payloadJson);
    expect(parsed.fixedCode).toBe('const answer = 42;');
    expect(parsed.rootCause).toBe('A missing initializer.');
    expect(parsed.similarIssues).toEqual(['Related off-by-one bug']);
    expect(parsed.testSuggestions).toEqual(['Assert answer === 42']);
    expect(parsed.inferredLanguage).toBe('typescript');
    expect(parsed.disclaimer).toBe(makeAiFixPayload().disclaimer);
  });

  it('accepts fenced json Markdown', async () => {
    const parsed = await parseAiFixPayload('```json\n' + payloadJson + '\n```');
    expect(parsed.explanation).toBe('The value was never assigned.');
  });

  it('falls back to the standard notice when the disclaimer is blank', async () => {
    expect((await parseAiFixPayload(withPatch({ disclaimer: '   ' }))).disclaimer).toBe(STANDARD_AI_DISCLAIMER);
  });

  it('falls back to the standard notice when the disclaimer is null or missing', async () => {
    expect((await parseAiFixPayload(withPatch({ disclaimer: null }))).disclaimer).toBe(STANDARD_AI_DISCLAIMER);
    expect((await parseAiFixPayload(withPatch({ disclaimer: undefined }))).disclaimer).toBe(
      STANDARD_AI_DISCLAIMER,
    );
  });

  it('accepts a null rootCause and keeps it null', async () => {
    expect((await parseAiFixPayload(withPatch({ rootCause: null }))).rootCause).toBeNull();
  });

  it.each([
    ['missing', undefined],
    ['blank', '  \t'],
    ['null', null],
  ])('normalises a %s inferredLanguage to null', async (_label, inferredLanguage) => {
    expect((await parseAiFixPayload(withPatch({ inferredLanguage }))).inferredLanguage).toBeNull();
  });

  it('trims a padded inferredLanguage', async () => {
    expect((await parseAiFixPayload(withPatch({ inferredLanguage: ' python ' }))).inferredLanguage).toBe('python');
  });

  it('rejects malformed JSON', async () => {
    await expect(parseAiFixPayload('{"fixedCode":')).rejects.toMatchObject({
      name: 'AiProviderError',
      reason: 'INVALID_RESPONSE',
    });
  });

  it('rejects a missing required field (rootCause must be present, even if null)', async () => {
    await expect(parseAiFixPayload(withPatch({ rootCause: undefined }))).rejects.toBeInstanceOf(AiProviderError);
  });

  it('rejects type-invalid arrays', async () => {
    await expect(parseAiFixPayload(withPatch({ similarIssues: [1, 2] }))).rejects.toMatchObject({
      reason: 'INVALID_RESPONSE',
    });
  });

  it('rejects a non-string inferredLanguage', async () => {
    await expect(parseAiFixPayload(withPatch({ inferredLanguage: 7 }))).rejects.toMatchObject({
      reason: 'INVALID_RESPONSE',
    });
  });

  it('rejects the legacy snake_case shape on its own', async () => {
    const legacy = JSON.stringify({
      fixed_code: 'const answer = 42;',
      explanation: 'The value was never assigned.',
      root_cause: 'A missing initializer.',
      similar_issues: [],
      test_suggestions: [],
    });
    await expect(parseAiFixPayload(legacy)).rejects.toMatchObject({ reason: 'INVALID_RESPONSE' });
  });

  it('rejects non-string content', async () => {
    await expect(parseAiFixPayload(null)).rejects.toMatchObject({ reason: 'INVALID_RESPONSE' });
  });

  it('never puts model output into the error', async () => {
    const leaky = withPatch({ fixedCode: '', explanation: 'MODEL_SENTINEL_51c' });
    const error = await parseAiFixPayload(leaky).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(AiProviderError);
    expect(JSON.stringify(error) + String((error as Error).message)).not.toContain('MODEL_SENTINEL_51c');
  });
});
