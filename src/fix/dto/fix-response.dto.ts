import { FIX_RESPONSE_SCHEMA_VERSION, FixResponse, FixResponseMeta, STANDARD_AI_DISCLAIMER } from '@ai-fix/types';
import { AiFixPayload } from '../../ai/ai-fix-payload';

/**
 * The public 201 body: exactly the seven shared-contract fields plus `meta`. No provider metadata or
 * raw model content leaks out. `implements FixResponse` ties this DTO to @ai-fix/types at compile time.
 */
export class FixResponseDto implements FixResponse {
  fixedCode!: string;
  explanation!: string;
  rootCause!: string | null;
  similarIssues!: string[];
  testSuggestions!: string[];
  inferredLanguage!: string | null;
  disclaimer!: string;
  meta!: FixResponseMeta;

  static from(payload: AiFixPayload, correlationId: string): FixResponseDto {
    const response = new FixResponseDto();
    response.fixedCode = payload.fixedCode;
    response.explanation = payload.explanation;
    response.rootCause = payload.rootCause ?? null;
    response.similarIssues = [...payload.similarIssues];
    response.testSuggestions = [...payload.testSuggestions];
    response.inferredLanguage = payload.inferredLanguage?.trim() || null;
    response.disclaimer = payload.disclaimer?.trim() || STANDARD_AI_DISCLAIMER;
    response.meta = { correlationId, schemaVersion: FIX_RESPONSE_SCHEMA_VERSION };
    return response;
  }
}
