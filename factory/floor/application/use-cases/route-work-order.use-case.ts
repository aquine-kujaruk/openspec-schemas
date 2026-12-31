import { parsePlan } from "../../../shared/domain/schemas/plan-document.schema.ts";
import type { RouteParams, TopologyParams } from "../../../shared/domain/schemas/route.schema.ts";
import { RouteValueObject } from "../../../shared/domain/value-objects/route.value-object.ts";
import type { StageStartRepositoryInterface } from "../repository-interfaces/stage-start.repository-interface.ts";
import type { WorkOrderRepositoryInterface } from "../repository-interfaces/work-order.repository-interface.ts";

export class RouteWorkOrderUseCase {
  private readonly orders: WorkOrderRepositoryInterface;
  private readonly starts: StageStartRepositoryInterface;

  constructor(orders: WorkOrderRepositoryInterface, starts: StageStartRepositoryInterface) {
    this.orders = orders;
    this.starts = starts;
  }

  async execute(name: string, topology: TopologyParams): Promise<RouteParams | null> {
    const record = await this.orders.findWorkOrder(name);
    if (!record) return null;

    const started = await this.starts.startedStage(name);
    const { marks, read } = await this.starts.marksOf(name);
    const route = RouteValueObject.from({ change: name, plan: parsePlan(record.plan), topology, started: started?.number, marks, closings: await this.starts.closingsOf(name) });

    return { change: name, phases: route.phases, mayStart: route.mayStart, marks: read };
  }
}
