import type { FinalInspectionRepositoryInterface } from "../../application/repository-interfaces/final-inspection.repository-interface.ts";
import type { QualityCertificateAggregate } from "../../domain/aggregates/quality-certificate.aggregate.ts";
import type { WorkCenterParams } from "../../../shared/domain/schemas/work-center.schema.ts";
import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import type { GaugeReportParams } from "../../domain/schemas/inspect-work-order.schema.ts";
import type { FinalInspectionAdapterInterface } from "../adapter-interfaces/final-inspection.adapter-interface.ts";

export class FinalInspectionRepositoryImplementation implements FinalInspectionRepositoryInterface {
  private readonly records: FinalInspectionAdapterInterface;

  constructor(records: FinalInspectionAdapterInterface) {
    this.records = records;
  }

  async loadInspection(name: string) {
    try {
      return await this.records.load(name);
    } catch (cause) {
      if (cause instanceof QualityException) throw cause;

      throw new QualityException(`Unable to load work order ${name}`, { cause });
    }
  }

  async runGauges(files: string[]): Promise<GaugeReportParams> {
    return (await this.records.gauges(files)).map(({ name, assertionResults, status }) => {
      const assertions = assertionResults.map(({ ancestorTitles, title, status }) => ({
        requirement: (ancestorTitles.at(-1) ?? "").replace(/^Rule: /, ""),
        scenario: title,
        passed: status === "passed",
      }));

      if (status === "failed" && assertions.every(test => test.passed))
        assertions.push({ requirement: "", scenario: "Vitest suite execution", passed: false });

      return { name, assertions };
    });
  }

  runCheck({ workstream, line }: WorkCenterParams) {
    return this.records.run(["line", "check", "--workstream", workstream], line);
  }

  runTests(kind: "unit" | "integration", { line }: WorkCenterParams) {
    return this.records.run(["gauge", "run", kind], line);
  }

  checkFreshness() {
    return this.records.runEach(["gauge", "make", "--check"]);
  }

  runWholeCheck() {
    return this.records.runEach(["line", "check", "--whole"]);
  }

  runModuleChecks(products: string[]) {
    return this.records.moduleChecks(products);
  }

  runEndToEnd() {
    return this.records.endToEnd();
  }

  findWorkstream(file: string, line?: string) {
    return this.records.findWorkstream(file, line);
  }

  runAudit() {
    return this.records.audit();
  }

  readDigest(name: string) {
    return this.records.digest(name);
  }

  async changedPaths() {
    return this.records.changedPaths();
  }

  async knownPaths() {
    return this.records.knownPaths();
  }

  async ignoredPaths(paths: string[]) {
    return this.records.ignoredPaths(paths);
  }

  async presentPaths(paths: string[]) {
    return this.records.presentPaths(paths);
  }

  saveCertificate(certificate: QualityCertificateAggregate) {
    const { change, verdict, digest, scenarios, failing, review, procedures, e2e, tasks } = certificate;

    return this.records.save({ change, verdict, digest, scenarios, failing, review, procedures, e2e, tasks });
  }
}
