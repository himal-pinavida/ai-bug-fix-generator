import { FromSchema } from 'json-schema-to-ts';
import {
  AI_FIX_COMPLETION_JSON_SCHEMA,
  AiFixCompletion,
  FIX_RESPONSE_JSON_SCHEMA,
  FixResponse,
} from '../src';

/**
 * Compile-time parity between the hand-written interfaces and the JSON Schemas. `Equals` is exact
 * (it distinguishes optional vs required and `string` vs `string | null`), so any drift fails
 * `npm run typecheck` and this spec's compilation under ts-jest. The runtime `expect`s only exist
 * so the assertions are reported; the real check is that the `true` literals type-check.
 */
type Equals<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;

// The completion schema tolerates extra keys, so FromSchema adds an index signature; compare the
// declared properties only (extra-key tolerance is covered by the Ajv specs).
type DeclaredProperties<T> = {
  [K in keyof T as string extends K ? never : K]: T[K];
};

type FixResponseFromSchema = FromSchema<typeof FIX_RESPONSE_JSON_SCHEMA>;
type AiFixCompletionFromSchema = DeclaredProperties<FromSchema<typeof AI_FIX_COMPLETION_JSON_SCHEMA>>;

describe('schema/type parity (compile-time)', () => {
  it('FIX_RESPONSE_JSON_SCHEMA is exactly FixResponse', () => {
    const parity: Equals<FixResponseFromSchema, FixResponse> = true;
    expect(parity).toBe(true);
  });

  it('AI_FIX_COMPLETION_JSON_SCHEMA declares exactly AiFixCompletion', () => {
    const parity: Equals<AiFixCompletionFromSchema, AiFixCompletion> = true;
    expect(parity).toBe(true);
  });

  it('the equality check is sensitive to nullability, optionality and missing keys', () => {
    // If Equals were too lax, these would be `true` and the assignments would fail to compile.
    const nonNullableRootCause: Equals<
      FixResponseFromSchema,
      Omit<FixResponse, 'rootCause'> & { rootCause: string }
    > = false;
    const optionalFixedCode: Equals<
      AiFixCompletionFromSchema,
      Omit<AiFixCompletion, 'fixedCode'> & { fixedCode?: string }
    > = false;
    const missingMeta: Equals<FixResponseFromSchema, Omit<FixResponse, 'meta'>> = false;
    expect([nonNullableRootCause, optionalFixedCode, missingMeta]).toEqual([false, false, false]);
  });
});
