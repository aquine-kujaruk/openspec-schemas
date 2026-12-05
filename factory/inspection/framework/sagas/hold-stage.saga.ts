import { inspectWithFeedback } from "../../../shared/framework/saga.ts";
import type { StageHoldOutcome, StageInspection } from "../../application/use-cases/hold-stage.use-case.ts";
import type { StageHoldValueObject } from "../../domain/value-objects/stage-hold.value-object.ts";

type HoldOperations = {
  loadStages(): Promise<StageInspection[]>;
  check(helper: boolean, stages: StageInspection[], session?: string): Promise<StageHoldOutcome>;
  raise(change: string, findings: string[]): Promise<void>;
};

type HoldInput = HoldOperations & { helper: boolean; session?: string };

const holdStage = inspectWithFeedback({
  load: (input: HoldInput) => input.loadStages(),
  inspect: (input, stages) => input.check(input.helper, stages, input.session),
  raise: (input, { change, findings }: StageHoldOutcome["feedback"][number]) => input.raise(change, findings),
});

export class HoldStageSaga {
  private readonly operations: HoldOperations;

  constructor(operations: HoldOperations) {
    this.operations = operations;
  }

  async execute(helper = false, session?: string): Promise<StageHoldValueObject> {
    return (await holdStage({ ...this.operations, helper, session })).hold;
  }
}
