import { AI_FIX_COMPLETION_JSON_SCHEMA } from '../src';
import { compileSchema } from './ajv-support';
import openAiCompletion from './fixtures/openai-json-mode-completion.json';

/**
 * NFR 2: the completion schema must accept what OpenAI JSON mode actually returns — a chat
 * completion whose `choices[0].message.content` is a JSON *string*.
 */
const validate = compileSchema(AI_FIX_COMPLETION_JSON_SCHEMA);

function content(): Record<string, unknown> {
  return JSON.parse(openAiCompletion.choices[0].message.content) as Record<string, unknown>;
}

describe('AI_FIX_COMPLETION_JSON_SCHEMA against an OpenAI JSON-mode completion', () => {
  it('fixture is a realistic chat.completion envelope with JSON-string content', () => {
    expect(openAiCompletion.object).toBe('chat.completion');
    expect(typeof openAiCompletion.choices[0].message.content).toBe('string');
    expect(openAiCompletion.choices[0].finish_reason).toBe('stop');
  });

  it('validates the parsed message content', () => {
    expect(validate(content())).toBe(true);
  });

  it('tolerates extra keys the model may add', () => {
    expect(validate({ ...content(), confidence: 'high' })).toBe(true);
  });

  it('tolerates omitted or null inferredLanguage and disclaimer (normalised by the server)', () => {
    const omitted = content();
    delete omitted.inferredLanguage;
    delete omitted.disclaimer;
    expect(validate(omitted)).toBe(true);
    expect(validate({ ...content(), inferredLanguage: null, disclaimer: null })).toBe(true);
  });

  it('requires exactly the five AI-authored content keys', () => {
    expect([...AI_FIX_COMPLETION_JSON_SCHEMA.required].sort()).toEqual([
      'explanation',
      'fixedCode',
      'rootCause',
      'similarIssues',
      'testSuggestions',
    ]);
  });

  it.each([...AI_FIX_COMPLETION_JSON_SCHEMA.required])('rejects content without %s', (key) => {
    const body = content();
    delete body[key];
    expect(validate(body)).toBe(false);
  });

  it('rejects the legacy snake_case shape', () => {
    const legacy = {
      fixed_code: 'x',
      explanation: 'y',
      root_cause: 'z',
      similar_issues: [],
      test_suggestions: [],
    };
    expect(validate(legacy)).toBe(false);
  });
});
