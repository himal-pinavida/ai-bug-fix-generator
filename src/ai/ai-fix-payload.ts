import { IsArray, IsNotEmpty, IsOptional, IsString, ValidateIf } from 'class-validator';
import { AiFixCompletion } from '@ai-fix/types';

/**
 * Validated provider payload (the model's JSON-mode output). `implements AiFixCompletion` makes the
 * compiler catch any key or type drift from the shared contract; a parity test keeps these
 * decorators aligned with AI_FIX_COMPLETION_JSON_SCHEMA. Extra keys are tolerated.
 */
export class AiFixPayload implements AiFixCompletion {
  @IsString()
  @IsNotEmpty()
  fixedCode!: string;

  @IsString()
  @IsNotEmpty()
  explanation!: string;

  // Required key; null means the model could not determine the cause. undefined is still rejected.
  @ValidateIf((payload: AiFixPayload) => payload.rootCause !== null)
  @IsString()
  rootCause!: string | null;

  @IsArray()
  @IsString({ each: true })
  similarIssues!: string[];

  @IsArray()
  @IsString({ each: true })
  testSuggestions!: string[];

  @IsOptional()
  @IsString()
  inferredLanguage?: string | null;

  @IsOptional()
  @IsString()
  disclaimer?: string | null;
}
