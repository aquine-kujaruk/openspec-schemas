import { QualityCertificateAggregate } from "../../domain/aggregates/quality-certificate.aggregate.ts";
import { FinalInspectionEntity } from "../../domain/entities/final-inspection.entity.ts";
import type { CheckFailureParams, QualityCertificateParams } from "../../domain/schemas/quality-certificate.schema.ts";
import type { StageCertificationParams } from "../../domain/schemas/certificate.schema.ts";
import type { FindingParams, LineRunParams } from "../../domain/schemas/inspect-work-order.schema.ts";
import type { FinalInspectionRepositoryInterface } from "../repository-interfaces/final-inspection.repository-interface.ts";

export type InspectionOptions = {
  proved?: string[];
  procedures?: Record<string, "passed" | "failed">;
};

export type InspectionOutcome = { certificate: QualityCertificateAggregate; feedback: FindingParams[] };

export class InspectWorkOrderUseCase {
  private readonly records: FinalInspectionRepositoryInterface;

  constructor(records: FinalInspectionRepositoryInterface) {
    this.records = records;
  }

  async execute(name: string, options: InspectionOptions = {}): Promise<InspectionOutcome> {
    const inspection = new FinalInspectionEntity(await this.records.loadInspection(name));
    const certification = inspection.builds ? await this.records.certifyChange(name) : undefined;
    const suites = inspection.suites();
    const ran = [...(certification ? FinalInspectionEntity.testsOf(certification) : []), ...(suites.length ? await this.records.runGauges(suites) : [])];
    const e2e = certification ? FinalInspectionEntity.endToEndOf(certification) : [];
    const failing = [...(certification ? await this.failuresOf(inspection, certification) : []), ...inspection.endToEndFailures(e2e)];
    failing.push(...inspection.freshnessFailures(await this.records.checkFreshness(), failing));
    if (certification && !failing.length) failing.push(...inspection.uncertified(certification));

    const named = inspection.namedPaths;

    const certificate = new QualityCertificateAggregate({
      workOrder: name,
      digest: await this.records.readDigest(name),
      scenarios: inspection.scenarioResults(ran, options.proved),
      failing,
      review: await this.audit(inspection),
      procedures: inspection.procedureEvidence(options.procedures),
      e2e,
      tasks: inspection.taskProofs({
        changed: await this.records.changedPaths(),
        known: await this.records.knownPaths(),
        ignored: await this.records.ignoredPaths(named),
        present: await this.records.presentPaths(named),
      }),
    });

    await this.records.saveCertificate(certificate);

    return { certificate, feedback: certificate.feedbackFindings((spec) => inspection.proverOf(spec)) };
  }

  private async failuresOf(inspection: FinalInspectionEntity, certification: StageCertificationParams): Promise<CheckFailureParams[]> {
    const { failures, whole } = inspection.failingZones(certification);

    return [...failures, ...await this.placeFailures(inspection, whole)];
  }

  /** Each failed run, on the workstreams that own the files it names. */
  private async placeFailures(inspection: FinalInspectionEntity, runs: LineRunParams[]): Promise<CheckFailureParams[]> {
    const failures = await Promise.all(runs.map(async (check) => {
      const owners = await Promise.all(FinalInspectionEntity.filesNamedIn(check.output).map((file) => this.records.findWorkstream(file, check.line)));

      return inspection.wholeFailures([...new Set(owners.filter((id): id is string => id !== undefined))], check);
    }));

    return failures.flat();
  }

  private async audit(inspection: FinalInspectionEntity): Promise<QualityCertificateParams["review"]> {
    const skipped = inspection.skippedReview();
    if (skipped) return skipped;

    try {
      return { state: "run", warnings: await this.records.runAudit() };
    } catch (failure) {
      return FinalInspectionEntity.incompleteReview(failure);
    }
  }
}
