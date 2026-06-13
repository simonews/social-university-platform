/**
 * Jest configuration for the backend unit tests.
 *
 * Tests transpile with ts-jest; `isolatedModules` is enabled in tsconfig.json so
 * the run is transpile-only for speed, and full type checking is handled by
 * `npm run build` (nest build / tsc). Spec files live next to the code they cover
 * (`*.spec.ts`) and are excluded from the production build via tsconfig.build.json.
 *
 * @type {import('ts-jest').JestConfigWithTsJest}
 */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/src', '<rootDir>/test'],
  testRegex: '\\.spec\\.ts$',
  moduleFileExtensions: ['ts', 'js', 'json'],
  setupFiles: ['reflect-metadata'],
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: 'tsconfig.json' }],
  },
  clearMocks: true,
};
