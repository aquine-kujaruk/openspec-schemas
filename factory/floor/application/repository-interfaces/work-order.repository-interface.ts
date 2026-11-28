import type { WorkOrderAggregate } from "../../domain/aggregates/work-order.aggregate.ts";
import type { WorkOrderName } from "../../../shared/domain/schemas/work-order-name.schema.ts";
import type { WorkOrderRecord } from "../../../shared/domain/schemas/work-order-record.schema.ts";

export interface WorkOrderRepositoryInterface {
  listStarted(root: string): { name: string; plan: string; product?: string }[];
  archiveWorkOrder(name: string, origin: string): Promise<{ success: boolean; output: string }>;
  findWorkOrder(name: WorkOrderName): Promise<WorkOrderRecord | null>;
  listWorkOrders(): Promise<WorkOrderRecord[]>;
  saveWorkOrder(order: WorkOrderAggregate): Promise<void>;
}
