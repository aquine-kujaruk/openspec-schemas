// Synced by feat2test. Matching step implementations are preserved.

import { ReviewCertificatesUseCase } from "../../application/use-cases/review-certificates.use-case.ts";
import { expect } from "vitest";
import { addTwoModules, INVOICE_ENTITY as domainFile, modulePackageProject } from "../../../shared/test/integration/module-packages.fixture.ts";
import { CheckModuleUseCase } from "../../application/use-cases/check-module.use-case.ts";
import { UNIT_TEST, expectRuns, seedProduct } from "./certified-product.fixture.ts";
import { InMemoryCertificateRepository } from "./repositories/in-memory-certificate.repository.ts";

const MODULES = ["billing", "orders"];
const ORDERS_FILE = "src/orders/domain/entities/order.entity.ts";

export function createSteps() {
  let project: ReturnType<typeof modulePackageProject>;
  let result: { status: number; output: string };
  let expectedFile: string;
  let certificates = new InMemoryCertificateRepository();
  let answer: Awaited<ReturnType<CheckModuleUseCase["execute"]>>;

  /** The check of billing over the zones of the product, in the checkout `certificates` stands for. */
  const checkBilling = async (workstream?: string) => {
    seedProduct(certificates);
    certificates.runs.length = 0;
    answer = await new CheckModuleUseCase(certificates, new ReviewCertificatesUseCase(certificates)).execute("billing", MODULES, { workstream });
  };

  const testSource = (passing: boolean) =>
    'import { expect, it } from "vitest";\nit("checks the invoice", () => expect(1).toBe(' + (passing ? "1" : "2") + '));\n';

  return {
    // Context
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
    async moduleCheckPassed(): Promise<void> {
      await checkBilling();
      expect(answer.exitStatus).toBe(0);
    },
    unitTestAt(path: string) {
      project.write(path, testSource(true));
    },

    // Action
    moduleChecked(checked: string) {
      result = project.cli("module", "check", checked);
    },
    async moduleCheckedFor(workstream: string): Promise<void> {
      await checkBilling(workstream === "none" ? undefined : workstream);
    },
    async moduleCheckedAfter(event: string): Promise<void> {
      const events: Record<string, () => void> = {
        nothing: () => undefined,
        "an edit of a unit test of billing": () => certificates.edit(UNIT_TEST),
        "an edit of an integration test of billing": () => certificates.edit("src/billing/test/integration/invoice-store.test.ts"),
        "an edit of a source of orders billing does not import": () => certificates.edit(ORDERS_FILE),
        "a later commit that changes only a source of orders": () => certificates.edit(ORDERS_FILE, { committed: true }),
        "a start in a new clone, where no commit attests it": () => certificates = new InMemoryCertificateRepository(),
      };

      expect(Object.keys(events)).toContain(event);
      events[event]!();
      await checkBilling();
    },

    // Outcome
    moduleCheckOutcome(outcome: string) {
      const pass = outcome === "passes";
      expect(result.status, result.output).toBe(pass ? 0 : 1);

      if (outcome === "fails naming no-tests-in-src") expect(result.output).toContain("no-tests-in-src");
      else if (!pass) expect(result.output).toContain(expectedFile);
    },
    moduleCheckRuns(runs: string): void {
      const every = ["app-domain", "infrastructure", "adapters", "backend-framework", "modules"];

      if (runs === "the rules and the tests of every workstream") expect(certificates.runs.map(({ workstream }) => workstream)).toEqual(every);
      else expectRuns(certificates, runs.replace(/: every result was kept$| and no test$/, ""));

      expect(certificates.commits).toEqual([]);
    },
    moduleCheckExitStatus(status: string): void {
      expect(answer.exitStatus).toBe(Number(status));
    },
    exitsListingModules(status: string, modules: string) {
      expect(result.status, result.output).toBe(Number(status));
      expect(result.output).toContain(modules);
    },
  };
}
