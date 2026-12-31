import { BuildingStageEntity } from "../../domain/entities/building-stage.entity.ts";
import { StageHoldValueObject } from "../../domain/value-objects/stage-hold.value-object.ts";
import type { StageHoldRepositoryInterface } from "../repository-interfaces/stage-hold.repository-interface.ts";

import type { BuildingStageParams } from "../../domain/schemas/stage-hold.schema.ts";

export type StageHoldOutcome = { hold: StageHoldValueObject; feedback: { change: string; findings: string[] }[] };

export class HoldStageUseCase {
  private readonly records: StageHoldRepositoryInterface;

  constructor(records: StageHoldRepositoryInterface) {
    this.records = records;
  }

  async execute(building: BuildingStageParams[], session?: string): Promise<StageHoldOutcome> {
    const held = building.map((stage) => new BuildingStageEntity(stage)).filter((stage) => !stage.isOwnedElsewhere(session));
    if (!held.length) return { hold: new StageHoldValueObject({ held: false, reasons: [] }), feedback: [] };

    const altered = await this.records.listHarnessFindings();
    const refused: string[] = [];
    const handed: string[] = [];
    const feedback: StageHoldOutcome["feedback"] = [];

    for (const found of held) {
      let order = found;
      const previous = await this.records.readRecord(order.name);

      if (order.isWaitingForFeedback(altered.length > 0)) {
        handed.push(order.feedbackNotice);

        continue;
      }

      let findings = altered;

      if (!altered.length) ({ order, findings } = await this.certify(found));

      if (findings.length) {
        const reported = order.reportedWhileAwaitingHelper(previous, findings);

        if (reported) {
          if (reported.record !== previous) await this.records.saveRecord(order.name, reported.record);
          refused.push(...reported.refused);
          handed.push(...reported.handed);

          continue;
        }

        const outcome = order.failed(previous, findings);
        await this.records.saveRecord(order.name, outcome.record);
        refused.push(...outcome.refused);
        handed.push(...outcome.handed);

        if (outcome.escalated) feedback.push({ change: order.name, findings });

        continue;
      }

      if (order.canComplete && await this.records.hasCurrentVerification(order.name)) {
        await this.records.resetRecord(order.name);

        continue;
      }

      const passed = order.passed(previous);
      await this.records.saveRecord(order.name, passed.record);
      refused.push(...passed.refused);
      handed.push(...passed.handed);
    }

    return {
      hold: new StageHoldValueObject({ held: refused.length > 0, reasons: refused.length ? refused : handed }),
      feedback,
    };
  }

  /** The stage as its certification leaves it, and what holds it. */
  private async certify(order: BuildingStageEntity): Promise<{ order: BuildingStageEntity; findings: string[] }> {
    const phase = order.phaseToInspect;
    if (!phase) return { order, findings: [] };

    const certification = await this.records.certifyStage(order.name, phase.number);

    return { order: order.after(certification), findings: order.findingsOf(phase.number, certification) };
  }
}
