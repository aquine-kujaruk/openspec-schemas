import { CheckpointRecordEntity } from "../../domain/entities/checkpoint-record.entity.ts";
import type { CheckpointRecordParams, HandedInParams } from "../../domain/schemas/checkpoint.schema.ts";
import { CheckpointRouteValueObject } from "../../domain/value-objects/checkpoint-route.value-object.ts";
import type { CheckpointRepositoryInterface } from "../repository-interfaces/checkpoint.repository-interface.ts";
import { BriefCheckpointUseCase } from "./brief-checkpoint.use-case.ts";

export class AnswerCheckpointUseCase {
  private readonly checkpoints: CheckpointRepositoryInterface;
  private readonly briefing: BriefCheckpointUseCase;

  constructor(checkpoints: CheckpointRepositoryInterface) {
    this.checkpoints = checkpoints;
    this.briefing = new BriefCheckpointUseCase(checkpoints);
  }

  async execute(change: string, checkpoint: string, handed: HandedInParams): Promise<{ taken: number; refused: string[]; open: number }> {
    const route = CheckpointRouteValueObject.from(await this.checkpoints.declaredFor(change));
    const declaration = route.checkpoints.find(({ name }) => name === checkpoint);
    if (!declaration) return { taken: 0, refused: ["there is no such checkpoint"], open: 0 };

    const work = await this.briefing.workOf(change, declaration);
    if (!work.takesVerdicts) return { taken: 0, refused: ["a command runs it"], open: 0 };

    const { cells, changed } = work.isInspected ? await this.briefing.tableOf(work) : { cells: [], changed: [] };
    const waiting = await this.briefing.waitOf(change, declaration, route);
    if (waiting) return { taken: 0, refused: [waiting], open: CheckpointRecordEntity.required(work.openCells(cells, changed)).length };

    const named = [...(handed.answers ?? []).flatMap(({ seen }) => seen?.file ?? []), ...(handed.findings ?? []).flatMap(({ file }) => file ?? [])];
    const lines = await this.checkpoints.linesOf(change, declaration, [...new Set(named)]);
    let outcome = { taken: 0, refused: [] as string[], open: 0 };

    await this.checkpoints.update(change, checkpoint, (kept) => {
      const latest = work.with(kept);
      const { record, taken, refused } = latest.take(handed, latest.openCells(cells, changed), lines);
      const after = taken ? latest.after(record).openCells(cells, []) : latest.openCells(cells, changed);
      outcome = { taken, refused, open: CheckpointRecordEntity.required(after).length };

      return record;
    });

    return outcome;
  }
}
