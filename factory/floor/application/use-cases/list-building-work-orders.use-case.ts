import { parsePlan } from "../../../shared/domain/schemas/plan-document.schema.ts";
import type { WorkOrderRepositoryInterface } from "../repository-interfaces/work-order.repository-interface.ts";

type Validation = { schema: string; ready: boolean };

type BuildingWorkOrder = {
  name: string;
  schema: string;
  products: string[];
  plan: ReturnType<typeof parsePlan>;
  builds: boolean;
};

export class ListBuildingWorkOrdersUseCase {
  private readonly orders: WorkOrderRepositoryInterface;

  constructor(orders: WorkOrderRepositoryInterface) {
    this.orders = orders;
  }

  async execute(
    root: string,
    validate: (name: string) => Promise<Validation | null>,
    builds: (process: string) => Promise<boolean>,
  ): Promise<BuildingWorkOrder[]> {
    const found: BuildingWorkOrder[] = [];

    for (const { name, plan, products } of this.orders.listStarted(root)) {
      const verdict = await validate(name);
      if (!verdict?.ready) continue;

      found.push({ name, schema: verdict.schema, products, plan: parsePlan(plan), builds: await builds(verdict.schema) });
    }

    return found;
  }
}
