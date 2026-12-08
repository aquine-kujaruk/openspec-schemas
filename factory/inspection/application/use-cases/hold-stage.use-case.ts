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

  async execute(helper: boolean, building: StageInspection[], session?: string): Promise<StageHoldOutcome> {
    const outcome = await this.holdStages(helper, building, session);
    // A helper passes: its main agent publishes. Asked last, so what the gate itself wrote counts.
    const unpublished = helper ? [] : await this.records.listUnpublished();
    if (!unpublished.length) return outcome;

    const reasons = unpublished.map((name) => `${name} has changes GitHub lacks: run \`pnpm exec factory artifact publish ${name}\``);

    return { ...outcome, hold: new StageHoldValueObject({ held: true, reasons: [...reasons, ...outcome.hold.reasons] }) };
  }

  private async holdStages(helper: boolean, building: StageInspection[], session?: string): Promise<StageHoldOutcome> {
    const held = building.filter(({ stage }) => !new BuildingStageEntity(stage).isOwnedElsewhere(session));
    if (!held.length) return { hold: new StageHoldValueObject({ held: false, reasons: [] }), feedback: [] };

    const altered = await this.records.listHarnessFindings();
    const refused: string[] = [];
    const handed: string[] = [];
    const feedback: StageHoldOutcome["feedback"] = [];

    for (const { stage, workstreams } of held) {
      const order = new BuildingStageEntity(stage);
      const previous = await this.records.readRecord(order.name);

      if (order.isWaitingForFeedback(helper, altered.length > 0)) {
        handed.push(order.feedbackNotice);

        continue;
      }

      const findings = altered.length ? altered : await this.inspectStage(order, workstreams, previous.phase);

      if (findings.length) {
        const reported = helper ? undefined : order.reportedWhileAwaitingHelper(previous, findings);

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

      if (order.canComplete(helper) && await this.records.hasCurrentVerification(order.name)) {
        await this.records.resetRecord(order.name);

        continue;
      }

      const carried = order.carried(previous, helper);
      await this.records.saveRecord(order.name, { phase: previous.phase, failures: 0, waitingFor: "the agent", findings: [], ...carried });

      if (helper) continue;

      if (carried.awaiting) handed.push(order.awaitingNotice(carried.awaiting));
      else refused.push(order.continuation(previous.phase));
    }

    return {
      hold: new StageHoldValueObject({ held: refused.length > 0, reasons: refused.length ? refused : handed }),
      feedback,
    };
  }

  private async inspectStage(order: BuildingStageEntity, workstreams: StageWorkstream[], started?: string): Promise<string[]> {
    const phase = order.phaseToInspect(started);
    if (!phase) return [];

    const { checks, kinds } = order.inspectionOf(phase, workstreams);
    const found: string[] = [];

    for (const id of checks) {
      const checked = await this.records.runCheck(order, id);
      if (checked.status !== 0) found.push(`the check of ${id} fails:\n${checked.output}`);
    }

    for (const kind of kinds) {
      const tested = await this.records.runTests(order, kind);
      if (tested.status !== 0) found.push(`the ${kind} tests fail:\n${tested.output}`);
    }

    return found;
  }
}
