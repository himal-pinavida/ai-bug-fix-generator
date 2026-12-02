import { FixService } from '../src/fix/fix.service';
import { MAX_FIELD_LENGTH } from '../src/common/constants';
import { RequestContextService } from '../src/common/request-context';
import { StructuredLogger } from '../src/common/structured-logger';
import { ValidationError } from '../src/errors/validation.error';
import { AiProviderUnavailableError } from '../src/errors/ai-provider-unavailable.error';
import { makeAiFixPayload, RecordingAiProvider, RecordingLogSink } from './doubles';

function harness(provider = new RecordingAiProvider()) {
  const sink = new RecordingLogSink();
  const context = new RequestContextService();
  const service = new FixService(provider, new StructuredLogger(sink, context), context);
  // Every call runs inside a request context, as the correlation middleware guarantees over HTTP.
  const fix = (code: unknown, error: unknown) => context.run('fixed-id', () => service.fix(code, error));
  return { provider, sink, service, fix };
}

const CODE = 'function add(a, b) {\n  return a - b;\n}';
const ERROR = 'AssertionError: expected 3 but received -1';

describe('FixService', () => {
  it('calls the provider once, maps exactly seven fields plus meta, and logs metadata only', async () => {
    const { provider, sink, fix } = harness();

    const response = await fix(CODE, ERROR);

    expect(provider.calls).toBe(1);
    expect(JSON.parse(provider.prompts[0].user)).toEqual({
      code_snippet: CODE,
      error_message: ERROR,
    });
    expect(Object.keys(response).sort()).toEqual([
      'disclaimer',
      'explanation',
      'fixedCode',
      'inferredLanguage',
      'meta',
      'rootCause',
      'similarIssues',
      'testSuggestions',
    ]);
    expect(response.meta).toEqual({ correlationId: 'fixed-id', schemaVersion: '1.0.0' });
    expect(response.inferredLanguage).toBe('typescript');
    expect(sink.text()).not.toContain('function add');
    expect(sink.text()).not.toContain('AssertionError');
    const completed = sink.records.find((record) => record.event === 'fix_request_completed');
    expect(typeof completed?.durationMs).toBe('number');
    expect(typeof completed?.responseBytes).toBe('number');
  });

  it.each([
    ['missing snippet', undefined, ERROR],
    ['blank snippet', '   ', ERROR],
    ['non-string snippet', 42, ERROR],
    ['over-length snippet', 'x'.repeat(MAX_FIELD_LENGTH + 1), ERROR],
    ['missing error message', CODE, undefined],
    ['blank error message', CODE, '\n\t'],
  ])('rejects %s for non-HTTP callers before invoking the provider', async (_label, code, error) => {
    const { provider, fix } = harness();
    await expect(fix(code, error)).rejects.toBeInstanceOf(ValidationError);
    expect(provider.calls).toBe(0);
  });

  it('propagates a typed unavailable-provider error unchanged', async () => {
    const provider = new RecordingAiProvider();
    provider.failure = new AiProviderUnavailableError();
    const { fix } = harness(provider);
    await expect(fix(CODE, ERROR)).rejects.toBeInstanceOf(AiProviderUnavailableError);
  });

  it('copies arrays defensively and maps a null rootCause and blank language to null', async () => {
    const provider = new RecordingAiProvider();
    provider.result = makeAiFixPayload({ rootCause: null, inferredLanguage: '  ' });
    const { fix } = harness(provider);

    const response = await fix(CODE, ERROR);

    expect(response.rootCause).toBeNull();
    expect(response.inferredLanguage).toBeNull();
    expect(response.similarIssues).toEqual(provider.result.similarIssues);
    expect(response.similarIssues).not.toBe(provider.result.similarIssues);
  });

  it('rejects outside a request context instead of minting a second correlation ID', async () => {
    const { provider, service } = harness();

    await expect(service.fix(CODE, ERROR)).rejects.toThrow('No correlation ID in the request context.');
    expect(provider.calls).toBe(0);
  });
});
