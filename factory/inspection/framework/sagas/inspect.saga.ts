import { stagedSaga } from "../../../shared/framework/saga.ts";
import type { InspectWorkOrderUseCase } from "../../application/use-cases/inspect-work-order.use-case.ts";
import type { RaisedParams } from "../../domain/schemas/checkpoint.schema.ts";

type InspectionOptions = Parameters<InspectWorkOrderUseCase["execute"]>[1];
type InspectionOutcome = Awaited<ReturnType<InspectWorkOrderUseCase["execute"]>>;

type InspectionOperations<Process> = {
  loadProcess(name: string): Promise<Process>;
  inspect(name: string, options: InspectionOptions, process: Process): Promise<InspectionOutcome>;
  /** Drops what an earlier verification of the change raised. */
  clear(name: string): Promise<void>;
  raise(name: string, raised: RaisedParams): Promise<void>;
};

type InspectionInput<Process> = InspectionOperations<Process> & { name: string; options: InspectionOptions };

const inspection = <Process>() => stagedSaga({
  prepare: (input: InspectionInput<Process>) => input.loadProcess(input.name),
  // What is to raise, none for a change that is only checked or was not judged.
  execute: async ({ inspect, name, options }, process: Process) => {
    const outcome = await inspect(name, options, process);

    return { outcome, raised: options.checkOnly || "refused" in outcome ? undefined : outcome.raised };
  },
  finish: {
    // With nothing to raise, what was raised before is dropped all the same.
    needed: ({ raised }) => raised !== undefined,
    async execute(input, { raised = [] }) {
      await input.clear(input.name);
      for (const piece of raised) await input.raise(input.name, piece);
    },
  },
});

export class InspectSaga<Process> {
  private readonly operations: InspectionOperations<Process>;
  private readonly workflow = inspection<Process>();

  constructor(operations: InspectionOperations<Process>) {
    this.operations = operations;
  }

  async execute(name: string, options: InspectionOptions): Promise<InspectionOutcome> {
    return (await this.workflow({ ...this.operations, name, options })).outcome;
  }
}
