/**
 * Jest config: ts-jest, unit (*.spec.ts) and HTTP e2e (*.e2e-spec.ts). Specs under
 * packages/types/test (the shared @ai-fix/types contract) run under this same root config.
 */
module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  testRegex: '\\.(spec|e2e-spec)\\.ts$',
  testPathIgnorePatterns: ['/node_modules/', '<rootDir>/dist/', '<rootDir>/packages/types/dist/'],
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: 'tsconfig.json' }],
  },
  collectCoverageFrom: ['src/**/*.ts'],
  coveragePathIgnorePatterns: ['main.ts'],
  testEnvironment: 'node',
  testTimeout: 30000,
};
