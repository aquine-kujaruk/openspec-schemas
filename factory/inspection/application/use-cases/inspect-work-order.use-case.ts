import { WorkCenterValueObject } from "../../../shared/domain/value-objects/work-center.value-object.ts";
import { QualityCertificateAggregate } from "../../domain/aggregates/quality-certificate.aggregate.ts";
import { FinalInspectionEntity } from "../../domain/entities/final-inspection.entity.ts";
import type { CheckFailureParams, QualityCertificateParams } from "../../domain/schemas/quality-certificate.schema.ts";
import type { FindingParams, LineRunParams, ResourceRunParams } from "../../domain/schemas/inspect-work-order.schema.ts";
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
    const gauges = inspection.gauges().map(({ file }) => file);
    const ran = gauges.length ? await this.records.runGauges(gauges) : [];
    const failing = await this.inspectWorkstreams(inspection);

    if (inspection.builds && inspection.checkedByModule.length && !failing.length)
      failing.push(...await this.placeFailures(inspection, await this.records.runModuleChecks(inspection.checkedByModule)));

    if (inspection.builds && !failing.length)
      failing.push(...await this.placeFailures(inspection, await this.records.runWholeCheck()));

    const e2e = inspection.runsEndToEnd ? await this.records.runEndToEnd() : [];
    failing.push(...inspection.endToEndFailures(e2e));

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

  private async inspectWorkstreams(inspection: FinalInspectionEntity): Promise<CheckFailureParams[]> {
    const failing: CheckFailureParams[] = [];
    const failed = new Set<string>();
    const done = new Set<string>();

    for (let next = inspection.nextWorkstream(done); next; next = inspection.nextWorkstream(done)) {
      done.add(next.id);

      if (inspection.blocked(next, failed)) {
        failed.add(next.id);

        continue;
      }

      const center = WorkCenterValueObject.named(next.id);
      const check = await this.records.runCheck(center);
      const tests: ResourceRunParams[] = [];
      for (const kind of inspection.testKinds(next)) tests.push(await this.records.runTests(kind, center));
      const broken = inspection.brokenRun(check, tests);
      if (!broken) continue;

      failed.add(next.id);
      failing.push({ workstream: next.id, output: broken.output });
    }

    return [...failing, ...inspection.freshnessFailures(await this.records.checkFreshness(), failing)];
  }

  /** Each failed run, on the workstreams that own the files it names. */
  private async placeFailures(inspection: FinalInspectionEntity, runs: LineRunParams[]): Promise<CheckFailureParams[]> {
    const broken = runs.filter(({ status }) => status !== 0);

    const failures = await Promise.all(broken.map(async (check) => {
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
