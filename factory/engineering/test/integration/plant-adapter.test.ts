import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { PlantAdapter } from "../../infrastructure/adapters/plant.adapter.ts";
import { modulePackageProject } from "../../../shared/test/integration/module-packages.fixture.ts";

const ROOTS = { modulePackages: true, modules: "apps/api/src/*", productSpecs: "openspec/specs/*/*/spec.md" };

it.each([
  ["a project", "example", "factory line check --module billing"],
  ["the command's repository", "factory", "node factory/main.ts line check --module billing"],
])("writes the check of a module for %s", async (_where, name, rules) => {
  const { root, write, add } = modulePackageProject();
  write("package.json", JSON.stringify({ name, private: true, type: "module" }));
  write("factory/main.ts", "export {};\n");
  add("billing");

  await new PlantAdapter(root, async () => []).prepareModulePackages(root, "", ROOTS);

  expect(readFileSync(join(root, "apps/api/src/billing/vite.config.ts"), "utf8")).toContain(`cd ../../../.. && ${rules} && `);
});
