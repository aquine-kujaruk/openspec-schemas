import { BuildingStageEntity } from "../../domain/entities/building-stage.entity.ts";
import type { BuildingStageParams, StageAwaitingParams } from "../../domain/schemas/stage-hold.schema.ts";
import type { StageHoldRepositoryInterface } from "../repository-interfaces/stage-hold.repository-interface.ts";

export class AwaitStageUseCase {
  private readonly records: StageHoldRepositoryInterface;

  constructor(records: StageHoldRepositoryInterface) {
    this.records = records;
  }

  /** Records that the started phase of `stage` waits on `waitsOn`; throws QualityException when the stage has no pending task. */
  async execute(stage: BuildingStageParams, waitsOn: StageAwaitingParams["waitsOn"]): Promise<StageAwaitingParams> {
    const order = new BuildingStageEntity(stage);
    const awaiting = order.awaitingOf(waitsOn);
    const record = await this.records.readRecord(order.name);

    await this.records.saveRecord(order.name, { ...record, awaiting });

    return awaiting;
  }
}
