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
  it("names the kind a path is of by its place and its form, for both layouts", () => {
    const inside = ModuleRootsValueObject.of(ModuleRootsValueObject.localize(packaged));
    const folders = ModuleRootsValueObject.of(packaged);

    expect(inside.kindOf("apps/api/src/orders/test/unit/domain/order.entity.test.ts")).toBe("unit");
    expect(inside.kindOf("apps/api/src/orders/test/unit/domain/order.fixture.ts")).toBe("unit");
    expect(inside.kindOf("apps/api/src/orders/test/acceptance/get-order/get-order.feature.steps.ts")).toBe("acceptance");
    expect(inside.kindOf("apps/api/src/orders/test/acceptance/get-order/get-order.feature.test.ts")).toBe("acceptance");
    expect(inside.kindOf("apps/api/src/orders/test/acceptance/repositories/in-memory-orders.repository.ts")).toBe("acceptance");
    expect(inside.kindOf("apps/api/src/orders/test/integration/orders-repository.test.ts")).toBe("integration");
    expect(inside.kindOf("apps/api/src/orders/test/e2e/create-order.e2e.ts")).toBe("e2e");
    expect(inside.kindOf("apps/api/src/shared/test/e2e/http.fixture.ts")).toBe("e2e");
    expect(folders.kindOf("test/unit/orders/domain/order.entity.test.ts")).toBe("unit");
  });

  it("names no kind for a file outside every root or in a form of none", () => {
    const inside = ModuleRootsValueObject.of(ModuleRootsValueObject.localize(packaged));

    expect(inside.kindOf("apps/api/src/orders/domain/order.entity.test.ts")).toBeUndefined();
    expect(inside.kindOf("apps/api/src/orders/test/contract/orders.test.ts")).toBeUndefined();
    expect(inside.kindOf("apps/api/src/orders/test/unit/domain/order.entity.spec.ts")).toBeUndefined();
    expect(inside.kindOf("apps/api/src/orders/test/unit/domain/helper.ts")).toBeUndefined();
    expect(inside.kindOf("apps/api/src/orders/test/e2e/orders.test.ts")).toBeUndefined();
    expect(inside.kindOf("apps/api/src/orders/test/integration/orders.e2e.ts")).toBeUndefined();
    expect(inside.kindOf("apps/api/src/orders/test/acceptance/orders.test.ts")).toBeUndefined();
  });

  it("takes a code file for a test by the form of its name or by a folder named for tests", () => {
    expect(ModuleRootsValueObject.namesTest("src/orders/domain/order.entity.spec.ts")).toBe(true);
    expect(ModuleRootsValueObject.namesTest("src/orders/domain/order.e2e.ts")).toBe(true);
    expect(ModuleRootsValueObject.namesTest("scripts/smoke.test.mjs")).toBe(true);
    expect(ModuleRootsValueObject.namesTest("src/orders/get-order.feature.steps.ts")).toBe(true);
    expect(ModuleRootsValueObject.namesTest("tests/smoke.js")).toBe(true);
    expect(ModuleRootsValueObject.namesTest("src/orders/__tests__/order.ts")).toBe(true);
    expect(ModuleRootsValueObject.namesTest("src/orders/domain/order.entity.ts")).toBe(false);
    expect(ModuleRootsValueObject.namesTest("src/orders/test/unit/orders.json")).toBe(false);
    expect(ModuleRootsValueObject.namesTest("src/contest/domain/latest.ts")).toBe(false);
  });

  it("tells the configuration of another runner from that of the product's own", () => {
    for (const file of ["jest.config.ts", "apps/api/playwright.config.mjs", "cypress.config.js", "apps/api/.mocharc.json", ".mocharc", "karma.conf.js", "vitest.workspace.ts", "cypress.json", ".taprc"])
      expect(ModuleRootsValueObject.configuresOtherRunner(file), file).toBe(true);

    for (const file of ["vite.config.ts", "apps/api/vitest.config.ts", "apps/api/e2e.config.ts", "factory.config.ts", "src/orders/framework/config.ts"])
      expect(ModuleRootsValueObject.configuresOtherRunner(file), file).toBe(false);

    expect(ModuleRootsValueObject.configuresOwnRunner("apps/api/e2e.config.ts")).toBe(true);
    expect(ModuleRootsValueObject.configuresOwnRunner("apps/api/src/orders/vite.config.ts")).toBe(true);
    expect(ModuleRootsValueObject.configuresOwnRunner("apps/api/jest.config.ts")).toBe(false);
  });
});
