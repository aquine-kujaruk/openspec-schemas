// Synced by feat2test. Matching step implementations are preserved.

import { expect } from "vitest";
import { addTwoModules, INVOICE_ENTITY as domainFile, modulePackageProject } from "../../../shared/test/integration/module-packages.fixture.ts";

export function createSteps() {
  let project: ReturnType<typeof modulePackageProject>;
  let result: { status: number; output: string };
  let expectedFile: string;

  const testSource = (passing: boolean) =>
    'import { expect, it } from "vitest";\nit("checks the invoice", () => expect(1).toBe(' + (passing ? "1" : "2") + '));\n';

  return {
    productWithTwoModules() {
      project = modulePackageProject();
      addTwoModules(project);
    },
    somethingBroken(broken: string) {
      if (broken === "nothing is broken") return;
      const module = broken.includes("billing") ? "billing" : "orders";
      const prefix = project.modulePath + "/" + module + "/";
      const rule = broken.includes("a rule");
      expectedFile = prefix + (rule ? domainFile : "test/unit/" + domainFile.replace(/\.ts$/, ".test.ts"));

      project.write(expectedFile, rule ? "export const identity = process.pid;\n" : testSource(false));
    },
    unitTestAt(path: string) {
      project.write(path, testSource(true));
    },
    moduleChecked(checked: string) {
      result = project.cli("module", "check", checked);
    },
    moduleCheckOutcome(outcome: string) {
      const pass = outcome === "passes";
      expect(result.status, result.output).toBe(pass ? 0 : 1);

      if (outcome === "fails naming no-tests-in-src") expect(result.output).toContain("no-tests-in-src");
      else if (!pass) expect(result.output).toContain(expectedFile);
    },
    exitsListingModules(status: string, modules: string) {
      expect(result.status, result.output).toBe(Number(status));
      expect(result.output).toContain(modules);
    },
  };
}
