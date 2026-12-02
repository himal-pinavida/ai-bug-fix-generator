import Ajv, { ValidateFunction } from 'ajv';

/**
 * Strict Ajv (draft-07 default entry point) compiling the package's `as const` schemas. Union types
 * (`['string', 'null']`) are how nullability is expressed, so they are explicitly allowed.
 */
export function compileSchema(schema: object): ValidateFunction {
  const ajv = new Ajv({ strict: true, allowUnionTypes: true, allErrors: true });
  return ajv.compile(schema);
}
