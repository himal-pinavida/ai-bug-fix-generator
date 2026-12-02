# Fix response contract v1 is camelCase, versioned and carries correlation metadata

- **Status:** Accepted

## Context

Story 31 defines the AI fix response as a shared, versioned contract for both the NestJS backend and
the Next.js frontend. It names seven fields in camelCase (`fixedCode`, `explanation`, `rootCause`,
`similarIssues`, `testSuggestions`, `inferredLanguage`, `disclaimer`) and requires the correlation ID
in response metadata. NFR 2 requires compatibility with OpenAI JSON mode.

`ADR 20261109154411 fix-api-wire-contract-and-error-envelope` decided that a successful
`POST /api/fix` returns `201` with **exactly six snake_case fields** (`fixed_code`, `explanation`,
`root_cause`, `similar_issues`, `test_suggestions`, `disclaimer`). Its Context explicitly considered
and **rejected** camelCase responses that appeared in adjacent story drafts. This ADR therefore does
not continue that decision: it reverses part of it.

Forces in favour of reversing now:

- the story and its tasks name the fields in camelCase, and add `inferredLanguage` and `meta`;
- the error envelope from the same ADR is already camelCase (`statusCode`, `correlationId`), so the
  six-field snake_case success body was the odd one out;
- there are no consumers of the success body yet (the frontend has not been built), so the break is
  cheapest now;
- TypeScript consumers use camelCase natively, so a shared interface needs no key mapping.

No Active, reviewed ADR constraint for this project covers the response shape (the Brunelly
constraint list was empty for this change).

## Decision

This ADR **overrides the success-response clause** of
`ADR 20261109154411 fix-api-wire-contract-and-error-envelope`: a successful `POST /api/fix` now returns
`201` with exactly the seven camelCase content fields at the top level plus
`meta: { correlationId, schemaVersion }` — a flat shape, not a `data`/`meta` envelope — as defined by
`FixResponse` and `FIX_RESPONSE_JSON_SCHEMA` in `@ai-fix/types` (`packages/types`).

Everything else in that ADR remains in force and unchanged: the snake_case request body
`{ code_snippet, error_message }` and its validation, the error envelope and its codes, the status
codes (201/400/500/503), the 102,400-byte limit returned as `400 PAYLOAD_TOO_LARGE`, and the
`X-Correlation-Id` header. The old ADR file is left untouched; this record supersedes only its
success-body clause.

Details:

- **Nullability.** `rootCause` and `inferredLanguage` are `string | null` (null = could not be
  determined / unknown), aligned with Story 35's null defaults. `similarIssues` and `testSuggestions`
  are always arrays, possibly empty. `fixedCode`, `explanation` and `disclaimer` are non-empty strings;
  the server fills `disclaimer` with `STANDARD_AI_DISCLAIMER` and normalises a missing/blank
  `inferredLanguage` to `null`.
- **Correlation.** `meta.correlationId` is read from `RequestContextService` and is always equal to the
  `X-Correlation-Id` header. If no ID is in context, `FixService` throws a plain `Error` (mapped to a
  generic 500) rather than minting a second ID, which would silently break that equality.
- **Versioning.** `meta.schemaVersion` = `FIX_RESPONSE_SCHEMA_VERSION` = the `@ai-fix/types` package
  version (`1.0.0`). Patch = docs only; minor = additive optional field; major = removing, renaming,
  retyping or changing nullability, which also bumps the schema `$id` (`fix-response/vN`). The HTTP API
  document `docs/api/openapi.yaml` moved to `2.0.0` because the wire shape broke.
- **Provider mode.** The OpenAI call stays on JSON mode (`response_format: { type: 'json_object' }`).
  The model is prompted with the keys and descriptions of `AI_FIX_COMPLETION_JSON_SCHEMA`, and its
  output is validated server-side. Switching to strict Structured Outputs (`type: 'json_schema'`,
  `strict: true`) would require every key in `required` (optional fields expressed as nullable) and
  `additionalProperties: false` on the completion schema, plus a model that supports it.

## Consequences

- Breaking change for any client of the old six-field body; there are none yet, and the API version
  (`2.0.0`) and `schemaVersion` make the break explicit.
- The e2e suite locks the exact eight keys, the exact `meta` keys, header/body correlation-ID
  equality, and full-body validation against `FIX_RESPONSE_JSON_SCHEMA`.
- A missing request context now fails a fix request loudly (500) instead of returning an unusable ID.
- **Follow-up:** the request body is snake_case while the success body is camelCase. Aligning the
  request casing is a separate breaking change and needs its own decision.
