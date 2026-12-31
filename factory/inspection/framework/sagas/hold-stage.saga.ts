import { inspectWithFeedback } from "../../../shared/framework/saga.ts";
import type { StageHoldOutcome } from "../../application/use-cases/hold-stage.use-case.ts";
import type { BuildingStageParams } from "../../domain/schemas/stage-hold.schema.ts";
import type { StageHoldValueObject } from "../../domain/value-objects/stage-hold.value-object.ts";

type HoldOperations = {
  loadStages(): Promise<BuildingStageParams[]>;
  check(building: BuildingStageParams[], session?: string): Promise<StageHoldOutcome>;
  raise(change: string, findings: string[]): Promise<void>;
};

type HoldInput = HoldOperations & { session?: string };

const holdStage = inspectWithFeedback({
  load: (input: HoldInput) => input.loadStages(),
  inspect: (input, building) => input.check(building, input.session),
  raise: (input, { change, findings }: StageHoldOutcome["feedback"][number]) => input.raise(change, findings),
});

export class HoldStageSaga {
  private readonly operations: HoldOperations;

  constructor(operations: HoldOperations) {
    this.operations = operations;
  }

  async execute(session?: string): Promise<StageHoldValueObject> {
    return (await holdStage({ ...this.operations, session })).hold;
  }
}
