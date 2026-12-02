// The fix API's response contract: the single source of truth for what POST /api/fix returns.
// The NestJS backend implements these types (and builds its AI prompt from the schemas); the Next.js
// frontend imports the same types, so both sides change together. Add a file per feature and export
// it here. Relative imports only, and no dependencies: that keeps the package cycle-free.
export * from './fix-response/version';
export * from './fix-response/disclaimer';
export * from './fix-response/fix-response';
export * from './fix-response/ai-fix-completion';
export * from './fix-response/fix-response.schema';
export * from './error-response';
