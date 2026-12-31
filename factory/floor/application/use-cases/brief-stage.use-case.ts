import { parsePlan } from "../../../shared/domain/schemas/plan-document.schema.ts";
import type { TopologyParams } from "../../../shared/domain/schemas/route.schema.ts";
import { RouteValueObject } from "../../../shared/domain/value-objects/route.value-object.ts";
import { WorkOrderAggregate } from "../../domain/aggregates/work-order.aggregate.ts";
import { StageBriefValueObject } from "../../domain/value-objects/stage-brief.value-object.ts";
import type { StagePreparation } from "../repository-interfaces/stage-start.repository-interface.ts";
import type { WorkOrderRepositoryInterface } from "../repository-interfaces/work-order.repository-interface.ts";

/** skills: where the skill of each workstream is, by its name. */
type BriefGiven = { topology: TopologyParams; skills: Record<string, string>; modulePackages: StagePreparation["modulePackages"] };

export class BriefStageUseCase {
  private readonly orders: WorkOrderRepositoryInterface;

  constructor(orders: WorkOrderRepositoryInterface) {
    this.orders = orders;
  }

  async execute(name: string, phase: number, { topology, skills, modulePackages }: BriefGiven): Promise<StageBriefValueObject | { refused: string }> {
    const record = await this.orders.findWorkOrder(name);
    if (!record) return { refused: `this checkout holds no change called ${name}` };

    const plan = parsePlan(record.plan);
    // What a phase reads depends on the files of the change alone: neither a start nor a mark is asked.
    const stage = RouteValueObject.from({ change: name, plan, topology, started: undefined, marks: {} }).stage(phase);
    const order = WorkOrderAggregate.from(record);
    const built = order.plan.stageNumbered(phase);
    if (!stage || !built) return { refused: `the plan has no phase ${phase}` };

    const drawings = order.drawingsOf(built, modulePackages);

    return StageBriefValueObject.from({
      change: name, stage, plan, skill: stage.workstream ? skills[stage.workstream] : undefined,
      checks: StageBriefValueObject.commandsOf(order.moduleChecksOf(built, modulePackages)),
      specs: record.revisions.filter(({ drawing }) => drawings.includes(drawing)).map(({ drawing, document }) => ({ path: `specs/${drawing}/spec.md`, text: document })),
    });
  }
}
