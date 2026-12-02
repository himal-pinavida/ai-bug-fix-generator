import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { STANDARD_AI_DISCLAIMER } from '@ai-fix/types';
import { AiFixPayload } from './ai-fix-payload';
import { AiProviderError } from '../errors/ai-provider.error';

function stripMarkdownFences(content: string): string {
  return content
    .trim()
    .replace(/^```(?:json)?\s*\n?/i, '')
    .replace(/\n?```\s*$/i, '')
    .trim();
}

/** Trimmed non-blank string, otherwise undefined. */
function nonBlank(value: string | null | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : undefined;
}

/**
 * Parse clean or fenced JSON, validate every required key/type, guarantee a non-empty disclaimer,
 * and normalise a missing/blank inferredLanguage to null.
 * All failures become AiProviderError('INVALID_RESPONSE'); the raw content and validator messages
 * (which can echo model output) never leave this function.
 */
export async function parseAiFixPayload(content: unknown): Promise<AiFixPayload> {
  if (typeof content !== 'string' || content.trim() === '') {
    throw new AiProviderError('INVALID_RESPONSE');
  }

  let raw: unknown;
  try {
    raw = JSON.parse(stripMarkdownFences(content));
  } catch {
    throw new AiProviderError('INVALID_RESPONSE');
  }

  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new AiProviderError('INVALID_RESPONSE');
  }

  const payload = plainToInstance(AiFixPayload, raw);
  const errors = await validate(payload, { whitelist: false, forbidUnknownValues: false });
  if (errors.length > 0) {
    throw new AiProviderError('INVALID_RESPONSE');
  }

  payload.disclaimer = nonBlank(payload.disclaimer) ?? STANDARD_AI_DISCLAIMER;
  payload.inferredLanguage = nonBlank(payload.inferredLanguage) ?? null;
  return payload;
}
