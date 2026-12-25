import { WorkCenterValueObject } from "../../../shared/domain/value-objects/work-center.value-object.ts";
import { BuildingStageEntity } from "../../domain/entities/building-stage.entity.ts";
import { StageHoldValueObject } from "../../domain/value-objects/stage-hold.value-object.ts";
import type { StageHoldRepositoryInterface } from "../repository-interfaces/stage-hold.repository-interface.ts";

import type { BuildingStageParams, StageWorkstream } from "../../domain/schemas/stage-hold.schema.ts";

export type StageInspection = { stage: BuildingStageParams; workstreams: StageWorkstream[] };
export type StageHoldOutcome = { hold: StageHoldValueObject; feedback: { change: string; findings: string[] }[] };

export class HoldStageUseCase {
  private readonly records: StageHoldRepositoryInterface;

  constructor(records: StageHoldRepositoryInterface) {
    this.records = records;
  }

  async execute(building: StageInspection[], session?: string): Promise<StageHoldOutcome> {
    const held = building.filter(({ stage }) => !new BuildingStageEntity(stage).isOwnedElsewhere(session));
    if (!held.length) return { hold: new StageHoldValueObject({ held: false, reasons: [] }), feedback: [] };

    const altered = await this.records.listHarnessFindings();
    const refused: string[] = [];
    const handed: string[] = [];
    const feedback: StageHoldOutcome["feedback"] = [];

    for (const { stage, workstreams } of held) {
      const order = new BuildingStageEntity(stage);
      const previous = await this.records.readRecord(order.name);

      if (order.isWaitingForFeedback(altered.length > 0)) {
        handed.push(order.feedbackNotice);

        continue;
      }

      const findings = altered.length ? altered : await this.inspectStage(order, workstreams, previous.phase);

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

  private async inspectStage(order: BuildingStageEntity, workstreams: StageWorkstream[], started?: string): Promise<string[]> {
    const phase = order.phaseToInspect(started);
    if (!phase) return [];

    const { checks, tests } = order.inspectionOf(phase, workstreams);
    const found: string[] = [];

    for (const id of checks) {
      const checked = await this.records.runCheck(order, WorkCenterValueObject.named(id));
      if (checked.status !== 0) found.push(`the check of ${id} fails:\n${checked.output}`);
    }

    for (const { workstream, kind } of tests) {
      const center = WorkCenterValueObject.named(workstream);
      const tested = await this.records.runTests(order, kind, center);
      if (tested.status !== 0) found.push(`the ${kind} tests ${center.line ? `of ${center.line} ` : ""}fail:\n${tested.output}`);
    }

    return found;
  }
}
