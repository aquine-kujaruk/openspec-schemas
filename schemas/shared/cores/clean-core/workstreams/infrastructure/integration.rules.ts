import { existsSync } from "node:fs";
import { classesOf, importsOf, moduleRoots, pascal } from "factory/sdk";
import { sourceStem } from "../../source-path.ts";
import type { Layer } from "factory/sdk";
import type { Options } from "factory/sdk";

/** Integration: one test per repository implementation, over the in-memory adapter of its module, a double typed by the real adapter interface, and one contract test per adapter, against the real system; what several tests share is a fixture of its module. Spec: `openspec/specs/architecture/integration`. */
export const integration = (o: Options): Layer => {
  const roots = moduleRoots.of(o);
  const layout = roots.testRoot("integration", "<module>");
  const zone = o.integration.includes("{module}") ? roots.testPattern("integration") : o.integration + "/**";

  return {
    name: "integration",
    fallow: {
      // A file belongs to the first zone that matches it, so the doubles go before the tests around them:
      // the module that chooses an adapter may import a double and nothing else of the tests.
      zones: [
        { name: "in-memory-adapters", patterns: [roots.testPattern("integration", "adapters/in-memory-*.adapter.ts")] },
        { name: "integration", patterns: [zone] },
      ],
      // Black box over the core: it composes the repository implementation with an adapter.
      boundaries: [{ from: "in-memory-adapters", allow: "*" }, { from: "integration", allow: "*" }],
      forbiddenCalls: [],
    },
    oxlint: () => [{ files: [zone], rules: { "no-console": "off" } }],
    archunit: (ctx) => {
      const root = o.modules.replace(/\/\*$/, "");
      const path = new RegExp(roots.testPath("integration", "([^/]+)-repository\\.test\\.ts"));
      const contractPath = new RegExp(roots.testPath("integration", "([^/]+)-adapter\\.test\\.ts"));
      const double = new RegExp(roots.testPath("integration", "adapters/in-memory-([a-z0-9-]+)\\.adapter\\.ts"));
      /** A contract test proves an adapter against the real system, so the repository rule leaves it out. */
      const isContractTest = (file: string) => file.endsWith("-adapter.test.ts");
      /** A fixture supports the tests of its module and is none of them: both rules leave it out. */
      const fixture = new RegExp(roots.testPath("integration", "(?:.+/)?[^/]+\\.fixture\\.ts"));
      return [
        {
          id: "integration-test-targets-repository-implementation",
          title: `every integration test targets an existing repository implementation: ${layout}/<x>-repository.test.ts ↔ ${root}/<module>/infrastructure/repository-implementations/<x>.repository-implementation.ts`,
          check: () =>
            ctx
              .files()
              .inFolder(zone)
              .should()
              .adhereTo((f) => {
                if (isContractTest(f.path) || fixture.test(f.path) || double.test(f.path)) return true;
                const m = path.exec(f.path);
                return (
                  !!m &&
                  existsSync(
                    `${root}/${m[1]}/infrastructure/repository-implementations/${m[2]}.repository-implementation.ts`,
                  )
                );
              }, `[integration-test-targets-repository-implementation] the path is ${layout}/<x>-repository.test.ts and that repository implementation exists in ${root}; what the tests share is a fixture, ${layout}/<x>.fixture.ts, and the adapter they run over a double, ${layout}/adapters/in-memory-<x>.adapter.ts`)
              .check(ctx.opts),
        },
        {
          id: "integration-adapter-is-an-adapter",
          title: `every file in ${layout}/adapters is in-memory-<name>.adapter.ts declaring InMemory<Name>Adapter implements <Name>AdapterInterface of its module`,
          check: () =>
            ctx
              .files()
              .inFolder(roots.testPattern("integration", "adapters/**"))
              .should()
              .adhereTo((f) => {
                const m = double.exec(f.path);
                if (!m) return false;
                const [, module, name] = m;
                const contract = `${pascal(name!)}AdapterInterface`;
                const imported = importsOf(f).some(
                  (i) =>
                    i.names.includes(contract) &&
                    sourceStem(i.resolved).endsWith(
                      `${root}/${module}/infrastructure/adapter-interfaces/${name}.adapter-interface`,
                    ),
                );

                return imported && classesOf(f.content).some(
                  (c) => c.name === `InMemory${pascal(name!)}Adapter` && c.implements.includes(contract),
                );
              }, `[integration-adapter-is-an-adapter] ${layout}/adapters/in-memory-<name>.adapter.ts declares \`class InMemory<Name>Adapter implements <Name>AdapterInterface\`, the interface imported from ${root}/<module>/infrastructure/adapter-interfaces`)
              .check(ctx.opts),
        },
        {
          id: "contract-test-targets-adapter",
          title: `every contract test targets an existing adapter: ${layout}/<x>-adapter.test.ts ↔ ${root}/<module>/infrastructure/adapters/<x>.adapter.ts`,
          check: () =>
            ctx
              .files()
              .inFolder(zone)
              .should()
              .adhereTo((f) => {
                if (!isContractTest(f.path)) return true;
                const m = contractPath.exec(f.path);
                return !!m && existsSync(`${root}/${m[1]}/infrastructure/adapters/${m[2]}.adapter.ts`);
              }, `[contract-test-targets-adapter] the path is ${layout}/<x>-adapter.test.ts and that adapter exists in ${root}`)
              .check(ctx.opts),
        },
      ];
    },
  };
};
