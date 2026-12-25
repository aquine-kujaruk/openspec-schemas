import { WorkOrderAggregate } from "../../domain/aggregates/work-order.aggregate.ts";

import type { WorkOrderRepositoryInterface } from "../repository-interfaces/work-order.repository-interface.ts";
import type { StagePreparation, StageStartRepositoryInterface } from "../repository-interfaces/stage-start.repository-interface.ts";

type Started = { state: "started"; phase: string; tasks: string[]; moduleChecks: { scope: string; modules: string[] }[] }
  | { state: "not ready" | "cannot start"; findings: string[] }
  | { state: "cannot validate"; message: string }
  | { state: "nothing to build" };

export class StartStageUseCase {
  private readonly orders: WorkOrderRepositoryInterface;
  private readonly setup: StageStartRepositoryInterface;

  constructor(orders: WorkOrderRepositoryInterface, setup: StageStartRepositoryInterface) {
    this.orders = orders;
    this.setup = setup;
  }

  async execute(name: string, findings: { rule: string; message: string }[], preparation: StagePreparation): Promise<Started> {
    const invalid = findings.find(({rule}) => rule === "not-validatable");
    if (invalid) return { state: "cannot validate", message: invalid.message };

    if (findings.length) return {
      state: "not ready",
      findings: findings.map(({rule, message}) => `[${rule}] ${message}`),
    };

    const record = await this.orders.findWorkOrder(name);
    const order = record && WorkOrderAggregate.from(record);

    if (!order || order.plan.stages.every(({complete}) => complete))
      return { state: "nothing to build" };

    const stage = order.startNextStage();
    const prepared = await this.setup.prepareStage(name, stage.title, preparation);
    if (!prepared.success) return { state: "cannot start", findings: [prepared.output] };

    const built = stage.linesBuilt(preparation.lines);
    const specs = order.revisions.map(({ drawing }) => drawing);
    // A change of one product keeps its modules as they are read; in one of several each spec is under its product.
    const crosses = order.lines.length > 1;

    return {
      state: "started",
      phase: stage.title,
      tasks: stage.operations.filter(({ done }) => !done).map(({ text }) => text),
      moduleChecks: preparation.modulePackages
        .filter(({ line }) => !crosses || built.includes(line))
        .map(({ line, scope, modulesFolder }) => ({ scope, modules: stage.modulesTouched(modulesFolder, specs, crosses ? line : undefined) })),
    };
  }
}
