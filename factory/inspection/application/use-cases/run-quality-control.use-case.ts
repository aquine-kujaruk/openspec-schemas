import { QualityControlRunAggregate } from "../../domain/aggregates/quality-control-run.aggregate.ts";
import { CheckRecordValueObject } from "../../domain/value-objects/check-record.value-object.ts";

import type { CheckRecordRepositoryInterface } from "../repository-interfaces/check-record.repository-interface.ts";
import type { InspectionRepositoryInterface } from "../repository-interfaces/inspection.repository-interface.ts";

export class RunQualityControlUseCase {
  private readonly repository: InspectionRepositoryInterface;
  private readonly records: CheckRecordRepositoryInterface;

  constructor(repository: InspectionRepositoryInterface, records: CheckRecordRepositoryInterface) {
    this.repository = repository;
    this.records = records;
  }

  /** Runs the line check and records its exit status with the revision it ran on, so the result survives whatever is done with the output. */
  async execute(line: string, scope: readonly string[], product: string): Promise<QualityControlRunAggregate> {
    const run = await this.repository.inspectLine(line, scope).catch(async (cause: unknown) => {
      await this.record(product, scope, 1);

      throw cause;
    });

    const inspected = QualityControlRunAggregate.from(run);

    await this.record(product, scope, inspected.exitCode());

    return inspected;
  }

  private async record(product: string, scope: readonly string[], exitStatus: number): Promise<void> {
    const revision = await this.records.readRevision();
    const record = new CheckRecordValueObject({ product, scope: [...scope], exitStatus, ...revision, recordedAt: new Date().toISOString() });

    await this.records.saveRecord({ ...record });
  }
}
