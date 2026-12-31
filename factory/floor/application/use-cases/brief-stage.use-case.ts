import { parsePlan, type PlanParams } from "../../../shared/domain/schemas/plan-document.schema.ts";
import type { TopologyParams } from "../../../shared/domain/schemas/route.schema.ts";
import { RouteValueObject, SEAMS } from "../../../shared/domain/value-objects/route.value-object.ts";
import { WorkOrderAggregate } from "../../domain/aggregates/work-order.aggregate.ts";
import { StageBriefValueObject } from "../../domain/value-objects/stage-brief.value-object.ts";
import type { ModuleFoldersParams } from "../../domain/schemas/stage.schema.ts";
import type { WorkOrderRepositoryInterface } from "../repository-interfaces/work-order.repository-interface.ts";

/** skills: where the skill of each workstream is, by its name, and the one that says how a seam is written, as `seams`. */
type BriefGiven = { topology: TopologyParams; skills: Record<string, string>; modules: ModuleFoldersParams };

export class BriefStageUseCase {
  private readonly orders: WorkOrderRepositoryInterface;

  constructor(orders: WorkOrderRepositoryInterface) {
    this.orders = orders;
  }

  async execute(name: string, phase: number, { topology, skills, modules }: BriefGiven): Promise<StageBriefValueObject | { refused: string }> {
    const record = await this.orders.findWorkOrder(name);
    if (!record) return { refused: `this checkout holds no change called ${name}` };

    const plan = parsePlan(record.plan);
    if (phase === SEAMS) return this.briefSeams(name, plan, { topology, skills });

    // What a phase reads depends on the files of the change alone: neither a start, nor a mark, nor a commit is asked.
    const stage = RouteValueObject.from({ change: name, plan, topology, started: undefined, marks: {} }).stage(phase);
    const order = WorkOrderAggregate.from(record);
    const built = order.plan.stageNumbered(phase);
    if (!stage || !built) return { refused: `the plan has no phase ${phase}` };

    const drawings = order.drawingsOf(built, modules);

    return StageBriefValueObject.from({
      change: name, stage, plan, skill: stage.workstream ? skills[stage.workstream] : undefined,
      checks: order.moduleChecksOf(built, modules),
      specs: record.revisions.filter(({ drawing }) => drawings.includes(drawing)).map(({ drawing, document }) => ({ path: `specs/${drawing}/spec.md`, text: document })),
    });
  }

  private briefSeams(change: string, plan: PlanParams, { topology, skills }: Pick<BriefGiven, "topology" | "skills">): StageBriefValueObject | { refused: string } {
    const { phases } = RouteValueObject.from({ change, plan, topology, started: undefined, marks: {} });

    return RouteValueObject.hasSeams(phases)
      ? StageBriefValueObject.ofSeams({ change, plan, phases, skill: skills.seams })
      : { refused: "the change has no seams: its phases read nothing of each other" };
  }
}
