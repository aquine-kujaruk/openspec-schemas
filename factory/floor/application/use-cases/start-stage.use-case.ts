import { parsePlan } from "../../../shared/domain/schemas/plan-document.schema.ts";
import { StageStateSchema, type TopologyParams } from "../../../shared/domain/schemas/route.schema.ts";
import { RouteValueObject, SEAMS, SEAMS_TITLE } from "../../../shared/domain/value-objects/route.value-object.ts";
import { WorkOrderAggregate } from "../../domain/aggregates/work-order.aggregate.ts";

import type { WorkOrderRepositoryInterface } from "../repository-interfaces/work-order.repository-interface.ts";
import type { Marked, StagePreparation, StageStartRepositoryInterface } from "../repository-interfaces/stage-start.repository-interface.ts";
import type { PhaseStandingParams } from "../../domain/schemas/stage-checkout.schema.ts";

type Started =
  | { state: "started"; phase: string; number: number; tasks: string[]; moduleChecks: string[]; mayStart: number[]; marked: Marked }
  | { state: "waits"; number: number; waitsFor: number[] }
  | { state: "not certified"; number: number; lacking: PhaseStandingParams[] }
  | { state: "refused"; reason: string }
  | { state: "not ready" | "cannot start"; findings: string[] }
  | { state: "cannot validate"; message: string }
  | { state: "nothing to build" };

/** phase: the number of the one to start; the first that may start when it is left out. repair: it is closed and is not certified. */
type StartGiven = { topology: TopologyParams; preparation: StagePreparation; phase?: number; repair?: boolean };

export class StartStageUseCase {
  private readonly orders: WorkOrderRepositoryInterface;
  private readonly setup: StageStartRepositoryInterface;

  constructor(orders: WorkOrderRepositoryInterface, setup: StageStartRepositoryInterface) {
    this.orders = orders;
    this.setup = setup;
  }

  async execute(name: string, findings: { rule: string; message: string }[], { topology, preparation, phase, repair }: StartGiven): Promise<Started> {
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
    const closings = await this.setup.closingsOf(name);
    const route = RouteValueObject.from({ change: name, plan: parsePlan(record.plan), topology, started, marks, closings });
    const asked = route.startOf(phase, started, { repair });

    if (asked.start === "nothing to build") return { state: asked.start };
    if (asked.start === "refused") return { state: asked.start, reason: asked.reason };
    if (asked.start === "waits") return { state: asked.start, number: asked.number, waitsFor: asked.waitsFor };

    if (asked.number === SEAMS) return closings.includes(SEAMS) ? { state: "refused", reason: "phase 0 is closed" } : this.startSeams(name, preparation, route.mayStart);

    // Only a repair may start a phase that is closed.
    const repairs = route.stage(asked.number)!.state === StageStateSchema.enum.closed;
    const stale = repairs ? await this.uncertified(name, [asked.number]) : [];
    if (repairs && !stale.length) return { state: "refused", reason: `phase ${asked.number} is certified` };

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
      tasks: repairs ? stale.flatMap((standing) => standing.lacking) : stage.operations.filter(({ done }) => !done).map(({ text }) => text),
      moduleChecks: order.moduleChecksOf(stage, preparation.modules),
      mayStart: route.mayStart.filter((other) => other !== number),
      marked: await this.setup.markBuilding(name, number),
    };
  }

  /** The signatures the phases read of each other: they have no task of the plan and their issue is the one of no phase. */
  private async startSeams(name: string, preparation: StagePreparation, mayStart: number[]): Promise<Started> {
    const prepared = await this.setup.prepareStage(name, { number: SEAMS, title: SEAMS_TITLE }, { ...preparation, seams: true });

    return prepared.success
      ? { state: "started", phase: SEAMS_TITLE, number: SEAMS, tasks: [], moduleChecks: [], mayStart, marked: "none" }
      : { state: "cannot start", findings: [prepared.output] };
  }

  /** Of some phases, the ones no commit certifies now. */
  private async uncertified(name: string, phases: number[]): Promise<PhaseStandingParams[]> {
    if (!phases.length) return [];

    return (await this.setup.certificationOf(name)).filter(({ number, certified }) => phases.includes(number) && !certified);
  }
}
