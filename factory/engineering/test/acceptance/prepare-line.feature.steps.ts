// Synced by feat2test. Matching step implementations are preserved.

import { appendFileSync, existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { expect } from "vitest";
import { parse } from "yaml";
import { addTwoModules, copyToAnotherFolder, installWorkspaceTool, INVOICE_ENTITY, modulePackageProject, runModuleCheck } from "../../../shared/test/integration/module-packages.fixture.ts";

export function createSteps() {
  let project: ReturnType<typeof modulePackageProject>;
  let result: { status: number; output: string };
  let repeated: ReturnType<typeof runModuleCheck>;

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
    productWithTwoModules(): void {
      project = modulePackageProject();
      addTwoModules(project);

      project.write(project.modulePath + "/billing/test/unit/" + INVOICE_ENTITY.replace(/\.ts$/, ".test.ts"), [
        'import { expect, it } from "vitest";',
        'import { InvoiceEntity } from "../../../../domain/entities/invoice.entity.ts";',
        'it("keeps the amount", () => expect(new InvoiceEntity({ amount: 1 })).toEqual({ amount: 1 }));',
      ].join("\n"));

      installWorkspaceTool(project.root);
      expect(project.cli("line", "prepare").status).toBe(0);
    },
    moduleCheckPassed(): void {
      const first = runModuleCheck(project.root, "billing");
      expect(first.status, first.output).toBe(0);
      expect(first.steps.map(({ outcome }) => outcome)).toEqual(["repeated", "repeated", "repeated", "repeated"]);
    },

    // Action
    linePrepared() {
      result = project.cli("line", "prepare");
      expect(result.status, result.output).toBe(0);
    },
    modulePackagesChecked() {
      result = project.cli("line", "prepare", "--check");
    },
    moduleCheckedAfter(change: string): void {
      const changes: Record<string, () => void> = {
        nothing: () => undefined,
        "a run of the check of orders": () => expect(runModuleCheck(project.root, "orders").status).toBe(0),
        "an edit of a source of orders": () => appendFileSync(pathOf("orders", INVOICE_ENTITY), "\n// edited\n"),
        "an edit of a source of billing": () => appendFileSync(pathOf("billing", INVOICE_ENTITY), "\n// edited\n"),
        "the opening of a change": () => project.write("openspec/changes/new-items/specs/api/orders/list-items/spec.md", "# List items\n"),
        "a copy to another folder": () => {
          // The test runner reads its own notes from the second run on, and only then could the check count them.
          appendFileSync(pathOf("billing", INVOICE_ENTITY), "\n// edited\n");
          expect(runModuleCheck(project.root, "billing").status).toBe(0);
          project = { ...project, root: copyToAnotherFolder(project.root) };
        },
      };

      expect(Object.hasOwn(changes, change)).toBe(true);
      changes[change]!();
      repeated = runModuleCheck(project.root, "billing");
      expect(repeated.status, repeated.output).toBe(0);
    },

    // Outcome
    moduleHasFiles(module: string, files: string) {
      const enabled = files === "package.json and vite.config.ts";
      expect(existsSync(pathOf(module, "package.json"))).toBe(enabled);
      expect(existsSync(pathOf(module, "vite.config.ts"))).toBe(enabled);
    },
    workspaceLists(member: string) {
      const workspace = join(project.root, "pnpm-workspace.yaml");

      if (member === "nothing") {
        expect(existsSync(workspace)).toBe(false);

        return;
      }

      expect(parse(readFileSync(workspace, "utf8")).packages).toContain(member);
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
    moduleRulesAre(rules: string): void {
      expect(repeated.steps.find(({ step }) => step === "line check")?.outcome, repeated.output).toBe(rules);
    },
    moduleTestsAre(tests: string): void {
      expect(repeated.steps.find(({ step }) => step === "gauge run unit")?.outcome, repeated.output).toBe(tests);
    },
  };
}
