import { expect, it } from "vitest";
import { ModulePackageValueObject } from "../../../../../factory/engineering/domain/value-objects/module-package.value-object.ts";

const billing = { scope: "api", module: "billing", toProjectRoot: "../../../..", imports: ["shared"] };

it("prints workspace dependencies in the private package manifest", () => {
  expect(JSON.parse(ModulePackageValueObject.of(billing).manifest)).toEqual({
    name: "@api/billing",
    private: true,
    type: "module",
    dependencies: { "@api/shared": "workspace:*" },
  });
});

it("checks the module from the workspace root for the selected product", () => {
  expect(ModulePackageValueObject.of({ ...billing, product: "api" }).viteConfig)
    .toContain('command: "cd ../../../.. && factory module check billing --product api"');
});

it("omits product selection for the root product", () => {
  expect(ModulePackageValueObject.of(billing).viteConfig)
    .toContain('command: "cd ../../../.. && factory module check billing"');
});
