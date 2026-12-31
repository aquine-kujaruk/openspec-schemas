import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import type { HandedInParams } from "../../domain/schemas/checkpoint.schema.ts";
import type { CheckpointRepositoryInterface } from "../repository-interfaces/checkpoint.repository-interface.ts";

export class AnswerCheckpointUseCase {
  private readonly checkpoints: CheckpointRepositoryInterface;

  constructor(checkpoints: CheckpointRepositoryInterface) {
    this.checkpoints = checkpoints;
  }

  async execute(change: string, checkpoint: string, handed: HandedInParams): Promise<{ taken: number; refused: string[]; open: number }> {
    throw new QualityException("not built yet");
  }
}
