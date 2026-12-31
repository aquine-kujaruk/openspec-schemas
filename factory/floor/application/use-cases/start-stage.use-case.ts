import { parsePlan } from "../../../shared/domain/schemas/plan-document.schema.ts";
import type { TopologyParams } from "../../../shared/domain/schemas/route.schema.ts";
import { RouteValueObject } from "../../../shared/domain/value-objects/route.value-object.ts";
import { WorkOrderAggregate } from "../../domain/aggregates/work-order.aggregate.ts";

import type { WorkOrderRepositoryInterface } from "../repository-interfaces/work-order.repository-interface.ts";
import type { Marked, PhaseCertification, StagePreparation, StageStartRepositoryInterface } from "../repository-interfaces/stage-start.repository-interface.ts";

type Started =
  | { state: "started"; phase: string; number: number; tasks: string[]; moduleChecks: string[]; mayStart: number[]; marked: Marked }
  | { state: "waits"; number: number; waitsFor: number[] }
  | { state: "not certified"; number: number; lacking: PhaseCertification[] }
  | { state: "refused"; reason: string }
  | { state: "not ready" | "cannot start"; findings: string[] }
  | { state: "cannot validate"; message: string }
  | { state: "nothing to build" };

/** phase: the number of the one to start; the first that may start when it is left out. */
type StartGiven = { topology: TopologyParams; preparation: StagePreparation; phase?: number };

export class StartStageUseCase {
  private readonly orders: WorkOrderRepositoryInterface;
  private readonly setup: StageStartRepositoryInterface;

  constructor(orders: WorkOrderRepositoryInterface, setup: StageStartRepositoryInterface) {
    this.orders = orders;
    this.setup = setup;
  }

  async execute(name: string, findings: { rule: string; message: string }[], { topology, preparation, phase }: StartGiven): Promise<Started> {
    const invalid = findings.find(({rule}) => rule === "not-validatable");
    if (invalid) return { state: "cannot validate", message: invalid.message };

    if (findings.length) return {
      state: "not ready",
      findings: findings.map(({rule, message}) => `[${rule}] ${message}`),
    };

    const record = await this.orders.findWorkOrder(name);
    if (!record) return { state: "nothing to build" };

    const started = (await this.setup.startedStage(name))?.number;
    const { marks } = await this.setup.marksOf(name);
    const route = RouteValueObject.from({ change: name, plan: parsePlan(record.plan), topology, started, marks, closings: await this.setup.closingsOf(name) });
    const asked = route.startOf(phase, started);

    if (asked.start === "nothing to build") return { state: asked.start };
    if (asked.start === "refused") return { state: asked.start, reason: asked.reason };
    if (asked.start === "waits") return { state: asked.start, number: asked.number, waitsFor: asked.waitsFor };

    const lacking = await this.uncertified(name, route.stage(asked.number)!.waitsFor);
    if (lacking.length) return { state: "not certified", number: asked.number, lacking };

    const order = WorkOrderAggregate.from(record);
    const stage = order.stageNumbered(asked.number);
    const { number, title } = stage;
    const prepared = await this.setup.prepareStage(name, { number, title }, preparation);
    if (!prepared.success) return { state: "cannot start", findings: [prepared.output] };

    return {
      state: "started",
      phase: title,
      number,
      tasks: stage.operations.filter(({ done }) => !done).map(({ text }) => text),
      moduleChecks: order.moduleChecksOf(stage, preparation.modules),
      mayStart: route.mayStart.filter((other) => other !== number),
      marked: await this.setup.markBuilding(name, number),
    };
  }

  /** Of the phases one waits for, the ones no commit certifies now. */
  private async uncertified(name: string, waitsFor: number[]): Promise<PhaseCertification[]> {
    if (!waitsFor.length) return [];

    return (await this.setup.certificationOf(name)).filter(({ number, certified }) => waitsFor.includes(number) && !certified);
  }
}
