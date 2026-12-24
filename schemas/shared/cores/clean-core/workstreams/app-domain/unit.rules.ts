import { existsSync } from "node:fs";
import { moduleRoots } from "factory/sdk";
import type { Layer, Options } from "factory/sdk";

/** Unit tests mirror the domain or application file they prove; what several tests share is a fixture of its module. Spec: `openspec/specs/architecture/unit`. */
export const unit = (o: Options): Layer => {
  const roots = moduleRoots.of(o);
  const layout = roots.testRoot("unit", "<module>");
  const zone = o.unit.includes("{module}") ? roots.testPattern("unit") : o.unit + "/**";

  return {
    name: "unit",
    fallow: {
      zones: [{ name: "unit", patterns: [zone] }],
      boundaries: [{ id: "unit-imports-only-the-core", from: "unit", allow: ["domain", "application"] }],
      forbiddenCalls: [],
    },
    oxlint: () => [{ files: [zone], rules: { "no-console": "off" } }],
    archunit: (ctx) => {
      const root = o.modules.replace(/\/\*$/, "");
      const path = new RegExp(roots.testPath("unit", "((?:domain|application)/.+)\\.test\\.ts"));
      /** A fixture supports the tests of its module and is none of them. */
      const fixture = new RegExp(roots.testPath("unit", "(?:.+/)?[^/]+\\.fixture\\.ts"));
      return [{
        id: "unit-test-targets-core-file",
        title: `every unit test targets an existing core file: ${layout}/<path>.test.ts ↔ ${root}/<module>/<path>.ts`,
        check: () => ctx.files().inFolder(zone).should().adhereTo((f) => {
          if (fixture.test(f.path)) return true;
          const m = path.exec(f.path);
          return !!m && existsSync(`${root}/${m[1]}/${m[2]}.ts`);
        }, `[unit-test-targets-core-file] the path is ${layout}/<path>.test.ts, starts with domain/ or application/, and its core file exists in ${root}; what the tests share is a fixture, ${layout}/<x>.fixture.ts`).check(ctx.opts),
      }];
    },
  };
};
