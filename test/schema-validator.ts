import Ajv, { ValidateFunction } from 'ajv';

/** Strict Ajv over a shared @ai-fix/types schema (nullability is expressed as union types). */
export function compileSchema(schema: object): ValidateFunction {
  return new Ajv({ strict: true, allowUnionTypes: true, allErrors: true }).compile(schema);
}
