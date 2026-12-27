import { defineFactory } from 'factory';

/**
 * The factory is a line of this plant, manufactured with the clean-backend process through its cli transport: its modules are
 * the folders of factory/, its drawings live under openspec/specs/factory/<module>/<use-case>, and
 * what belongs to the rest of the repository (schemas, packages, tools, their tests) is ignored.
 */
export default defineFactory({
  schema: 'clean-backend',
  transports: ['cli'],
  artifacts: { place: 'github' },
  modules: 'factory/*',
  modulePackages: true,
  // Written out because `test/schemas` keeps the suites of the specs that have no generated test.
  acceptance: 'factory/{module}/test/acceptance',
  unit: 'factory/{module}/test/unit',
  integration: 'factory/{module}/test/integration',
  e2e: 'factory/{module}/test/e2e',
  entry: ['factory/*.ts'],
  productSpecs: 'openspec/specs/factory/*/*/spec.md',
  ignore: [
    'schemas/**',
    'packages/**',
    'tools/**',
    'openspec/**',
    'docs/**',
    'dist/**',
    'test/schemas/**',
    '.github/**',
  ],
  restrictedAreas: [
    {
      name: 'rules',
      paths: ['schemas'],
      guidance: 'a rule changes through a change: plan it first',
    },
    {
      name: 'packages',
      paths: ['packages'],
      guidance: 'a package changes through a change: plan it first',
    },
    {
      name: 'build tools',
      paths: ['tools', 'install.sh'],
      guidance: 'the build changes through a change: plan it first',
    },
    {
      name: 'release',
      paths: ['.github'],
      guidance: 'the release changes through a change: plan it first',
    },
  ],
  committableAreas: [
    { name: 'documentation', paths: ['docs', 'CONTRIBUTING.md'] },
    { name: 'tests', paths: ['test'] },
    { name: 'root checks', paths: ['vite.config.ts'] },
  ],
});
