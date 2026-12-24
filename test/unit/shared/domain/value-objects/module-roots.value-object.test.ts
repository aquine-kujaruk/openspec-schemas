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

  const packaged: Options = {
    ...roots,
    integration: "test/integration",
    productSpecs: "openspec/specs/*/*/spec.md",
    e2e: "test/e2e",
    entry: [],
    frameworks: { core: { packages: [], patterns: [] }, infrastructure: { packages: [], patterns: [] } },
    schemaPackage: "zod",
    settings: {},
  };

  it("localizes the end-to-end root like the other roots, and keeps one written per module", () => {
    expect(ModuleRootsValueObject.localize(packaged).e2e).toBe("apps/api/src/{module}/test/e2e");
    expect(ModuleRootsValueObject.localize({ ...packaged, e2e: "flows/{module}" }).e2e).toBe("flows/{module}");
  });

  it("records the folders the roots shared while the modules were folders", () => {
    expect(ModuleRootsValueObject.localize(packaged).testsOutsideModules).toEqual(["test"]);
    expect(ModuleRootsValueObject.localize({ ...packaged, e2e: "journeys" }).testsOutsideModules).toEqual(["test", "journeys"]);
  });

  it("leaves out a shared folder that holds the modules root", () => {
    const inside = { ...packaged, modules: "src/*", unit: "src/unit" };

    expect(ModuleRootsValueObject.localize(inside).testsOutsideModules).toEqual(["test"]);
  });

  it("keeps the recorded folders when every root is already inside its module", () => {
    const once = ModuleRootsValueObject.localize(packaged);

    expect(ModuleRootsValueObject.localize(once)).toEqual(once);
  });

  it("resolves the end-to-end root of a module for both forms of the root", () => {
    const inside = ModuleRootsValueObject.of(ModuleRootsValueObject.localize(packaged));

    expect(inside.testRoot("e2e", "billing")).toBe("apps/api/src/billing/test/e2e");
    expect(inside.testPattern("e2e", "**/*.e2e.ts")).toBe("apps/api/src/*/test/e2e/**/*.e2e.ts");
    expect(ModuleRootsValueObject.of(packaged).testRoot("e2e", "billing")).toBe("test/e2e/billing");
    expect(ModuleRootsValueObject.of(packaged).testPattern("e2e", "**/*.e2e.ts")).toBe("test/e2e/*/**/*.e2e.ts");
  });
});
