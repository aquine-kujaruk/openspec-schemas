import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { PlantAdapter } from "../../infrastructure/adapters/plant.adapter.ts";
import { modulePackageProject } from "../../../shared/test/integration/module-packages.fixture.ts";

const ROOTS = { modulePackages: true, modules: "apps/api/src/*", productSpecs: "openspec/specs/*/*/spec.md" };
const BILLING = "apps/api/src/billing";

/** The kept check of a module as a release before this one generated it. */
const GENERATED = [
  'import { defineConfig } from "vite-plus";', "",
  "export default defineConfig({ run: { tasks: { check: {",
  '  command: "cd ../../../.. && factory line check --module billing && factory gauge run unit --module billing",',
  '  cache: { input: [{ auto: true }, { pattern: "!openspec", base: "workspace" }], output: [] },', "} } } });", "",
].join("\n");

it("writes the manifest of a module and no check, and names the kept check an earlier release generated until it goes", async () => {
  const { root, write, add } = modulePackageProject();
  add("billing");
  const plant = new PlantAdapter(root, async () => []);

  expect((await plant.prepareModulePackages(root, "", ROOTS)).sort()).toEqual([`${BILLING}/package.json`, "pnpm-workspace.yaml"]);
  expect(existsSync(join(root, BILLING, "vite.config.ts"))).toBe(false);
  expect(await plant.staleModulePackages(root, "", ROOTS)).toEqual([]);

  write(`${BILLING}/vite.config.ts`, GENERATED);
  expect(await plant.staleModulePackages(root, "", ROOTS)).toEqual([`${BILLING}/vite.config.ts`]);
  await plant.prepareModulePackages(root, "", ROOTS);
  expect(existsSync(join(root, BILLING, "vite.config.ts"))).toBe(false);
});

it("leaves the configuration somebody wrote in a module", async () => {
  const { root, write, add } = modulePackageProject();
  add("billing");
  write(`${BILLING}/vite.config.ts`, "export default { base: \"/billing\" };\n");
  const plant = new PlantAdapter(root, async () => []);
  await plant.prepareModulePackages(root, "", ROOTS);

  expect(readFileSync(join(root, BILLING, "vite.config.ts"), "utf8")).toContain("/billing");
  expect(await plant.staleModulePackages(root, "", ROOTS)).toEqual([]);
});
