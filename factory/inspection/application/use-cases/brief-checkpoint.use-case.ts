import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import type { CheckpointBriefParams } from "../../domain/schemas/checkpoint.schema.ts";
import type { CheckpointRepositoryInterface } from "../repository-interfaces/checkpoint.repository-interface.ts";

export class BriefCheckpointUseCase {
  private readonly checkpoints: CheckpointRepositoryInterface;

  constructor(checkpoints: CheckpointRepositoryInterface) {
    this.checkpoints = checkpoints;
  }

  async execute(change: string, checkpoint: string, asked: { family?: string; part?: number }): Promise<
    CheckpointBriefParams | { families: { family: string; open: number; parts: number }[] } | { refused: string }
  > {
    throw new QualityException("not built yet");
  }
}
