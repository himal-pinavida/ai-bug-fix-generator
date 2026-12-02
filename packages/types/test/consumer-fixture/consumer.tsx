// Next.js-style consumer of @ai-fix/types: bundler module resolution, isolatedModules, JSX.
// `npm run typecheck:consumers` compiles this file; it is never bundled or executed.
import type { FixResponse } from '@ai-fix/types';
import { FIX_RESPONSE_JSON_SCHEMA, STANDARD_AI_DISCLAIMER } from '@ai-fix/types';

export const RESPONSE_SCHEMA_ID: string = FIX_RESPONSE_JSON_SCHEMA.$id;

export function FixResultView({ result }: { result: FixResponse }) {
  const language: string = result.inferredLanguage ?? 'plaintext';
  const rootCause: string = result.rootCause ?? 'Root cause could not be determined.';
  return (
    <section data-correlation-id={result.meta.correlationId} data-schema-version={result.meta.schemaVersion}>
      <pre data-language={language}>{result.fixedCode}</pre>
      <p>{result.explanation}</p>
      <p>{rootCause}</p>
      <ul>{result.similarIssues.map((issue) => <li key={issue}>{issue}</li>)}</ul>
      <ul>{result.testSuggestions.map((test) => <li key={test}>{test}</li>)}</ul>
      <small>{result.disclaimer || STANDARD_AI_DISCLAIMER}</small>
    </section>
  );
}
