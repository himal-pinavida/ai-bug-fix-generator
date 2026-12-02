import { Inject, Injectable } from '@nestjs/common';
import { AI_PROVIDER, AiProvider } from '../ai/ai-provider';
import { buildFixPrompt } from '../ai/fix-prompt';
import { RequestContextService } from '../common/request-context';
import { StructuredLogger } from '../common/structured-logger';
import { FixResponseDto } from './dto/fix-response.dto';
import { validateFixInput } from './fix.validator';

@Injectable()
export class FixService {
  constructor(
    @Inject(AI_PROVIDER) private readonly provider: AiProvider,
    private readonly logger: StructuredLogger,
    private readonly context: RequestContextService,
  ) {}

  async fix(codeSnippet: unknown, errorMessage: unknown): Promise<FixResponseDto> {
    const input = validateFixInput(codeSnippet, errorMessage);
    // meta.correlationId must equal the X-Correlation-Id header, so never mint a second ID here.
    // A missing context is a wiring bug; the exception filter maps this to a generic 500.
    const correlationId = this.context.getCorrelationId();
    if (!correlationId) {
      throw new Error('No correlation ID in the request context.');
    }

    const prompt = buildFixPrompt(input.code_snippet, input.error_message);
    const startedAt = Date.now();

    const payload = await this.provider.generateFix(prompt);
    const response = FixResponseDto.from(payload, correlationId);

    this.logger.info('fix_request_completed', {
      durationMs: Date.now() - startedAt,
      responseBytes: Buffer.byteLength(JSON.stringify(response)),
    });

    return response;
  }
}
