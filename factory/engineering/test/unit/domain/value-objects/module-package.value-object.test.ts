import { expect, it } from "vitest";
import { ModulePackageValueObject } from "../../../../domain/value-objects/module-package.value-object.ts";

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
    .toContain('command: "cd ../../../.. && factory line check --module billing --product api'
      + ' && factory gauge run unit --module billing --product api'
      + ' && factory gauge run integration --module billing --product api'
      + ' && factory gauge run acceptance --module billing --product api"');
});

it("omits product selection for the root product", () => {
  expect(ModulePackageValueObject.of(billing).viteConfig)
    .toContain('command: "cd ../../../.. && factory line check --module billing && factory gauge run unit --module billing && ');
});

it("leaves out of what the check reads the files the tools write for themselves, those that hold the folder of the project and the open changes", () => {
  const { viteConfig } = ModulePackageValueObject.of(billing);

  for (const pattern of [
    "!node_modules/.vite/**", "!node_modules/.vite-temp/**", "!node_modules/.vitest-cache/**", "!node_modules/.cache/**", "!**/.factory-*",
    "!node_modules/.bin/**", "!.fallow/**", "!**/.fallow-verified", "!openspec", "!openspec/changes/**",
  ])
    expect(viteConfig).toContain('{ pattern: "' + pattern + '", base: "workspace" }');

  expect(viteConfig).toContain("{ auto: true }");
  expect(viteConfig).toContain("output: []");
  for (const file of ["package.json", "pnpm-lock.yaml", "node_modules/factory"]) expect(viteConfig).not.toContain(file);
});

it("checks a module of the command's own repository with the working tree, whatever release is installed", () => {
  const { viteConfig } = ModulePackageValueObject.of({ ...billing, module: "planning", toProjectRoot: "../..", workingTree: true });

  expect(viteConfig).toContain('command: "cd ../.. && node factory/main.ts line check --module planning && vitest run --project factory factory/planning/test"');

  for (const pattern of ["!package.json", "!pnpm-lock.yaml", "!.claude/**", "!openspec/schemas/**", "!node_modules/factory/**"])
    expect(viteConfig).toContain('{ pattern: "' + pattern + '", base: "workspace" }');
});

it("repeats in every module fewer lines than the duplication check counts as a clone", () => {
  const FEWEST_LINES_OF_A_CLONE = 5;
  const body = ModulePackageValueObject.of(billing).viteConfig.split("\n").filter((line) => line && !line.startsWith("import "));

  expect(body.length).toBeLessThan(FEWEST_LINES_OF_A_CLONE);
});
