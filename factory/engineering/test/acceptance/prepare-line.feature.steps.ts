// Synced by feat2test. Matching step implementations are preserved.

import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { expect } from "vitest";
import { parse } from "yaml";
import { modulePackageProject } from "../../../shared/test/integration/module-packages.fixture.ts";

export function createSteps() {
  let project: ReturnType<typeof modulePackageProject>;
  let result: { status: number; output: string };
  let keptCheck = "";

  const pathOf = (module: string, file: string) => join(project.root, project.modulePath, module, file);

  return {
    // Context
    productModulePackages(packages: string) {
      project = modulePackageProject(packages === "on");
    },
    productHasModule(module: string) {
      project.add(module);
    },
    productWithModulePackages() {
      project = modulePackageProject();
    },
    moduleNamedOnlyBy(module: string, source: string) {
      const spec = "api/" + module + "/list-items/spec.md";

      if (source === "a consolidated spec") {
        project.write("openspec/specs/" + spec, "# List items\n");
      } else {
        project.write("openspec/changes/new-items/.openspec.yaml", "schema: clean-backend\nx-product: api\n");
        project.write("openspec/changes/new-items/specs/" + spec, "# List items\n");
      }
    },
    moduleHoldsKeptCheck(held: string): void {
      expect(["as an earlier release generated it", "edited by hand"]).toContain(held);
      project.add("billing");

      keptCheck = [
        'import { defineConfig } from "vite-plus";', "", "export default defineConfig({ run: { tasks: { check: {",
        '  command: "cd ../../../.. && factory line check --module billing --product api",',
        '  cache: { input: [{ auto: true }, { pattern: "!openspec", base: "workspace" }], output: [] },', "} } } });", "",
        ...(held === "edited by hand" ? ["export const own = 1;", ""] : []),
      ].join("\n");

      project.write(project.modulePath + "/billing/vite.config.ts", keptCheck);
    },
    moduleImportsFrom(module: string, imports: string) {
      project.add(module);
      if (imports === "nothing") return;
      project.write(project.modulePath + "/" + imports + "/sample.ts", "export const sample = 1;\n");
      project.write(project.modulePath + "/" + module + "/sample.ts", 'export { sample } from "../' + imports + '/sample.ts";\n');
    },
    modulePackageState(state: string) {
      project.add("billing");
      expect(project.cli("line", "prepare").status).toBe(0);
      if (state === "edited by hand") project.write(project.modulePath + "/billing/package.json", "{}");
      if (state === "missing") rmSync(pathOf("billing", "package.json"));
    },

    // Action
    linePrepared() {
      result = project.cli("line", "prepare");
      expect(result.status, result.output).toBe(0);
    },
    modulePackagesChecked() {
      result = project.cli("line", "prepare", "--check");
    },

    // Outcome
    moduleHasFiles(module: string, files: string) {
      expect(existsSync(pathOf(module, "package.json"))).toBe(files === "package.json");
      expect(existsSync(pathOf(module, "vite.config.ts"))).toBe(false);
    },
    workspaceLists(member: string) {
      const workspace = join(project.root, "pnpm-workspace.yaml");

      if (member === "nothing") {
        expect(existsSync(workspace)).toBe(false);

        return;
      }

      expect(parse(readFileSync(workspace, "utf8")).packages).toContain(member);
    },
    keptCheckFileIs(left: string): void {
      const file = pathOf("billing", "vite.config.ts");
      expect(existsSync(file) ? readFileSync(file, "utf8") : "removed").toBe(left === "removed" ? left : keptCheck);
      expect(result.output.includes(`removed ${project.modulePath}/billing/vite.config.ts`)).toBe(left === "removed");
    },
    packageDeclares(module: string, dependencies: string) {
      const manifest = JSON.parse(readFileSync(pathOf(module, "package.json"), "utf8"));
      expect(manifest.dependencies ?? {}).toEqual(dependencies === "no dependency" ? {} : { [dependencies]: "workspace:*" });
    },
    modulePackagesOutcome(outcome: string) {
      const passed = outcome === "passes";
      expect(result.status, result.output).toBe(passed ? 0 : 1);
      if (!passed) expect(result.output).toContain(outcome.replace("fails naming ", "stale "));
    },
  };
}
