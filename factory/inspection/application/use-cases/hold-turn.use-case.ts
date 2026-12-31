import type { StageHoldRepositoryInterface } from "../repository-interfaces/stage-hold.repository-interface.ts";
import type { BuildingStageParams } from "../../domain/schemas/stage-hold.schema.ts";
import { HoldStageUseCase, type StageHoldOutcome } from "./hold-stage.use-case.ts";

/** Holds the main agent's turn: its stages, and every open change GitHub lacks something of. A helper is held by its stages alone. */
export class HoldTurnUseCase {
  private readonly records: StageHoldRepositoryInterface;

  constructor(records: StageHoldRepositoryInterface) {
    this.records = records;
  }

  async execute(building: BuildingStageParams[], session?: string): Promise<StageHoldOutcome> {
    const { hold, feedback } = await new HoldStageUseCase(this.records).execute(building, session);

    // Asked last, so what the gate itself wrote counts.
    return { hold: hold.withUnpublished(await this.records.listUnpublished()), feedback };
  }
}
