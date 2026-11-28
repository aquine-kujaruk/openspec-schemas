import type { WorkOrderRepositoryInterface } from "../repository-interfaces/work-order.repository-interface.ts";

export class ArchiveWorkOrderUseCase {
  private readonly orders: WorkOrderRepositoryInterface;

  constructor(orders: WorkOrderRepositoryInterface) {
    this.orders = orders;
  }

  execute(name: string, origin: string): Promise<{ success: boolean; output: string }> {
    return this.orders.archiveWorkOrder(name, origin);
  }
}
