# Shared contract types live in a dependency-free npm workspace package

- **Status:** Accepted

## Context

Story 31 (tasks 32–34) needs the fix-response types in one place importable by the NestJS backend
(CommonJS, `node10` resolution, compiled by `nest build`) and a Next.js frontend (bundler resolution,
`isolatedModules`), without circular dependencies, and with the types validated against the schema.
The backend sits at the repository root; restructuring into `apps/` was out of scope. A tsconfig
`paths` alias, or adding `packages/**` to the root `tsconfig.json` include, widens the compiler's
`rootDir` and moves `nest build` output from `dist/main.js` to `dist/src/main.js`, breaking
`start:prod`.

## Decision

The contract lives in `@ai-fix/types` at `packages/types`, an npm workspace (`"workspaces":
["packages/*"]`) with **no `dependencies` or `peerDependencies`**, built by `tsc` to CommonJS plus
`.d.ts` in `packages/types/dist` (git-ignored). It holds hand-written JSDoc'd interfaces plus draft-07
JSON Schemas declared `as const`, kept in step by tests rather than generated.

- The root consumes it as a normal dependency (`"@ai-fix/types": "1.0.0"`, linked by npm), with no
  `paths` aliases. `prebuild`, `pretypecheck`, `pretest`, `pretest:unit` and `pretest:e2e` run
  `npm run build:types`, so a deployment running `npm ci && npm run build` builds it first.
- Drift control: `FromSchema<typeof SCHEMA>` (json-schema-to-ts) must be exactly equal to each
  interface (compile-time, so `npm run typecheck` fails on key, optionality or nullability drift);
  strict Ajv accept/reject tests derive their cases from the schemas; a boundary test asserts every
  import in `src/` is relative and stays inside `src/` and that the package declares no dependencies;
  a consumer fixture compiles the package under bundler resolution.
- `ajv` and `json-schema-to-ts` are root **devDependencies** used only by tests.
- Runtime validation of provider output stays with class-validator (`AiFixPayload implements
  AiFixCompletion`), the existing codebase pattern; an Ajv/class-validator parity test keeps the two
  rule sets giving the same verdicts.

## Alternatives

- **zod schemas as the source of truth** — rejected: a runtime dependency in both the backend and the
  frontend bundle, and it breaks the zero-dependency boundary that guarantees no cycles.
- **Code generation (schema → types or types → schema)** — rejected: an extra generation step and
  generated artefacts to keep fresh, for a contract of eight fields; equality tests give the same
  guarantee with no build step.
- **Ajv as the runtime validator of provider output** — rejected: a new production dependency
  duplicating class-validator, which the codebase already uses for this.
- **tsconfig `paths` alias / including `packages/**` in the root tsconfig** — rejected: moves the
  `nest build` output and breaks `start:prod`.

## Consequences

- One source of truth for the response contract; the backend implements it (`FixResponseDto implements
  FixResponse`) and builds its prompt from `AI_FIX_COMPLETION_JSON_SCHEMA`.
- `dist/` must be built before the backend compiles or tests run; the `pre*` hooks do this, but a
  developer invoking `tsc`/`jest` directly must run `npm run build:types` first.
- Interfaces and schemas are both hand-edited, so every change touches two places; the parity tests
  turn a forgotten half into a failing `typecheck`/`test` rather than silent drift.
- The frontend lives elsewhere today; consuming the package from another repository needs a `file:`
  dependency or publishing to a registry (follow-up when the frontend is created).
