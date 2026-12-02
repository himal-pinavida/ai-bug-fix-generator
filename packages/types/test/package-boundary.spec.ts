import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { FIX_RESPONSE_JSON_SCHEMA, FIX_RESPONSE_SCHEMA_VERSION } from '../src';

/**
 * The no-cycles guard. The package must stay a leaf: no dependencies, and every import inside
 * src/ relative and resolving inside src/. The file population is derived from disk, not listed.
 */
const PACKAGE_ROOT = resolve(__dirname, '..');
const SRC = join(PACKAGE_ROOT, 'src');

function collectTs(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) return collectTs(full);
    return entry.endsWith('.ts') ? [full] : [];
  });
}

/** Every module specifier in `import … from`, `export … from`, bare `import '…'`, `require('…')`, `import('…')`. */
function specifiers(source: string): string[] {
  const patterns = [
    /\b(?:import|export)\s[^;'"]*?\bfrom\s*['"]([^'"]+)['"]/g,
    /\bimport\s*['"]([^'"]+)['"]/g,
    /\b(?:require|import)\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  ];
  return patterns.flatMap((pattern) => [...source.matchAll(pattern)].map((match) => match[1]));
}

/** Returns a reason when the specifier is not allowed from `file`, otherwise undefined. */
function violation(file: string, specifier: string): string | undefined {
  if (!specifier.startsWith('./') && !specifier.startsWith('../')) {
    return `${specifier} is not a relative import`;
  }
  const target = resolve(dirname(file), specifier);
  if (target !== SRC && !target.startsWith(SRC + sep)) {
    return `${specifier} escapes src/`;
  }
  return undefined;
}

/** Statements that the guard actually looked at: import/export-from specifiers plus export declarations. */
function checkedStatements(source: string): number {
  return specifiers(source).length + (source.match(/^export\s/gm)?.length ?? 0);
}

const files = collectTs(SRC);
const relativeFiles = files.map((file) => relative(SRC, file).split(sep).join('/'));

describe('@ai-fix/types package boundary', () => {
  it('reaches the contract files (the population is derived, not empty)', () => {
    expect(relativeFiles).toEqual(
      expect.arrayContaining([
        'index.ts',
        'fix-response/fix-response.ts',
        'fix-response/fix-response.schema.ts',
      ]),
    );
  });

  it.each(relativeFiles)('%s imports only relative modules inside src/', (file) => {
    const full = join(SRC, file);
    const source = readFileSync(full, 'utf8');
    expect(checkedStatements(source)).toBeGreaterThan(0);
    expect(specifiers(source).map((specifier) => violation(full, specifier)).filter(Boolean)).toEqual([]);
  });

  it('the checker rejects escaping and bare specifiers (it is not vacuous)', () => {
    const index = join(SRC, 'index.ts');
    const offending = [
      "import { x } from '../../src/x';",
      "export * from '../test/helpers';",
      "import Ajv from 'ajv';",
      "const z = require('zod');",
    ].join('\n');
    const found = specifiers(offending);
    expect(found).toEqual(['../../src/x', '../test/helpers', 'ajv', 'zod']);
    expect(found.map((specifier) => violation(index, specifier))).toEqual([
      '../../src/x escapes src/',
      '../test/helpers escapes src/',
      'ajv is not a relative import',
      'zod is not a relative import',
    ]);
    expect(violation(index, './fix-response/version')).toBeUndefined();
  });

  it('declares no dependencies or peerDependencies', () => {
    const pkg = JSON.parse(readFileSync(join(PACKAGE_ROOT, 'package.json'), 'utf8')) as Record<string, unknown>;
    expect(pkg.name).toBe('@ai-fix/types');
    expect(pkg.dependencies).toBeUndefined();
    expect(pkg.peerDependencies).toBeUndefined();
  });

  it('keeps the schema version, package version and schema $id in step', () => {
    const pkg = JSON.parse(readFileSync(join(PACKAGE_ROOT, 'package.json'), 'utf8')) as { version: string };
    expect(FIX_RESPONSE_SCHEMA_VERSION).toBe(pkg.version);
    expect(FIX_RESPONSE_JSON_SCHEMA.properties.meta.properties.schemaVersion.const).toBe(
      FIX_RESPONSE_SCHEMA_VERSION,
    );
    const major = pkg.version.split('.')[0];
    expect(FIX_RESPONSE_JSON_SCHEMA.$id).toContain(`/fix-response/v${major}`);
  });
});
