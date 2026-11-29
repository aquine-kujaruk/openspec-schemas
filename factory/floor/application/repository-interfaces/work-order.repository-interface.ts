import type { WorkOrderAggregate } from "../../domain/aggregates/work-order.aggregate.ts";
import type { WorkOrderNameParams } from "../../../shared/domain/schemas/work-order-name.schema.ts";
import type { WorkOrderRecordParams } from "../../../shared/domain/schemas/work-order-record.schema.ts";

export interface WorkOrderRepositoryInterface {
  listStarted(root: string): { name: string; plan: string; product?: string }[];
  archiveWorkOrder(name: string, origin: string): Promise<{ success: boolean; output: string }>;
  findWorkOrder(name: WorkOrderNameParams): Promise<WorkOrderRecordParams | null>;
  listWorkOrders(): Promise<WorkOrderRecordParams[]>;
  saveWorkOrder(order: WorkOrderAggregate): Promise<void>;
}
