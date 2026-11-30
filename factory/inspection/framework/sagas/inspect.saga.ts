import { inspectWithFeedback } from "../../../shared/framework/saga.ts";
import type { InspectionOptions, InspectionOutcome } from "../../application/use-cases/inspect-work-order.use-case.ts";
import type { QualityCertificateAggregate } from "../../domain/aggregates/quality-certificate.aggregate.ts";
import type { FindingParams } from "../../domain/schemas/inspect-work-order.schema.ts";

type InspectionOperations<Process> = {
  loadProcess(name: string): Promise<Process>;
  inspect(name: string, options: InspectionOptions, process: Process): Promise<InspectionOutcome>;
  raise(name: string, finding: FindingParams): Promise<void>;
};

type InspectionInput<Process> = InspectionOperations<Process> & { name: string; options: InspectionOptions };

const inspection = <Process>() => inspectWithFeedback({
  load: (input: InspectionInput<Process>) => input.loadProcess(input.name),
  inspect: (input, process) => input.inspect(input.name, input.options, process),
  raise: (input, finding: FindingParams) => input.raise(input.name, finding),
});

export class InspectSaga<Process> {
  private readonly operations: InspectionOperations<Process>;
  private readonly workflow = inspection<Process>();

  constructor(operations: InspectionOperations<Process>) {
    this.operations = operations;
  }

  async execute(name: string, options: InspectionOptions = {}): Promise<QualityCertificateAggregate> {
    return (await this.workflow({ ...this.operations, name, options })).certificate;
  }
}
