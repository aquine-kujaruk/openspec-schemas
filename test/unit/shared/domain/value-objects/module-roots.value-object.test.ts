import { describe, expect, it } from "vitest";
import { ModuleRootsValueObject } from "../../../../../factory/shared/domain/value-objects/module-roots.value-object.ts";
import type { Options } from "../../../../../factory/shared/domain/schemas/line-types.schema.ts";

const roots = {
  modules: "apps/api/src/*",
  acceptance: "test/acceptance",
  integration: "specs/{module}/integration",
  unit: "test/unit",
  modulePackages: true,
};

describe("module test roots", () => {
  const paths = ModuleRootsValueObject.of(roots);

  it("resolves a root for a named module", () => {
    expect(paths.testRoot("unit", "billing")).toBe("test/unit/billing");
    expect(paths.testRoot("integration", "billing")).toBe("specs/billing/integration");
  });

  it("matches tests of all modules", () => {
    expect(paths.testPattern("unit", "**/*.test.ts")).toBe("test/unit/*/**/*.test.ts");
    expect(paths.testPattern("integration")).toBe("specs/*/integration/**");
  });

  it("captures the module before the remainder of a test path", () => {
    expect("test/unit/billing/invoice.test.ts").toMatch(new RegExp(paths.testPath("unit", "(.*)")));
    expect(new RegExp(paths.testPath("integration", "(.*)")).exec("specs/billing/integration/invoice.test.ts")?.slice(1))
      .toEqual(["billing", "invoice.test.ts"]);
  });

  it("localizes only roots without a placeholder when module packages are enabled", () => {
    const options: Options = {
      ...roots,
      productSpecs: "openspec/specs/*/*/spec.md",
      e2e: "test/e2e",
      entry: [],
      frameworks: { core: { packages: [], patterns: [] }, infrastructure: { packages: [], patterns: [] } },
      schemaPackage: "zod",
      settings: {},
    };

    expect(ModuleRootsValueObject.localize(options)).toMatchObject({
      unit: "apps/api/src/{module}/test/unit",
      integration: "specs/{module}/integration",
    });

    const folders = { ...options, modulePackages: false };
    expect(ModuleRootsValueObject.localize(folders)).toEqual(folders);
  });
});
