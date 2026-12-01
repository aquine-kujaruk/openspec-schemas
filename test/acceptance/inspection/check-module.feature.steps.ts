// Synced by feat2test. Matching step implementations are preserved.

import { expect } from "vitest";
import { modulePackageProject } from "../../module-packages.ts";

const domainFile = "domain/entities/invoice.entity.ts";

export function createSteps() {
  let project: ReturnType<typeof modulePackageProject>;
  let result: { status: number; output: string };
  let expectedFile: string;

  const testSource = (passing: boolean) =>
    'import { expect, it } from "vitest";\nit("checks the invoice", () => expect(1).toBe(' + (passing ? "1" : "2") + '));\n';

  return {
    productWithTwoModules() {
      project = modulePackageProject();
      for (const module of ["billing", "orders", "shared"]) project.add(module);

      project.write(project.modulePath + "/shared/domain/schemas/validation.schema.ts", [
        "export const validateSchema = (target: object, schema: { parse: (props: unknown) => object }, props: unknown) =>",
        "  Object.assign(target, schema.parse(props));",
      ].join("\n"));

      for (const module of ["billing", "orders"]) {
        const root = project.modulePath + "/" + module + "/";
        project.write(root + "domain/schemas/invoice.schema.ts", [
          'import { z } from "zod";',
          'export const InvoiceSchema = z.object({ amount: z.number() });',
          'export type InvoiceParams = z.input<typeof InvoiceSchema>;',
        ].join("\n"));
        project.write(root + domainFile, [
          'import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";',
          'import { InvoiceSchema, type InvoiceParams } from "../schemas/invoice.schema.ts";',
          '',
          'export class InvoiceEntity {',
          '  constructor(props: InvoiceParams) {',
          '    validateSchema(this, InvoiceSchema, props);',
          '  }',
          '}',
        ].join("\n"));
      }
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
