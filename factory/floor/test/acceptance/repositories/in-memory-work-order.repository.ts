import type { WorkOrderRecordParams } from "../../../../shared/domain/schemas/work-order-record.schema.ts";
import type { WorkOrderRepositoryInterface } from "../../../application/repository-interfaces/work-order.repository-interface.ts";
import type { WorkOrderAggregate } from "../../../domain/aggregates/work-order.aggregate.ts";

export class InMemoryWorkOrderRepository implements WorkOrderRepositoryInterface {
  private readonly records = new Map<string, WorkOrderRecordParams>();
  readonly saved: WorkOrderAggregate[] = [];

  seed(record: Pick<WorkOrderRecordParams, "name" | "plan"> & Partial<WorkOrderRecordParams>): void {
    this.records.set(record.name, { process: "clean-backend", lines: [], revisions: [], feedback: [], ...record });
  }

  listStarted() {
    return [];
  }

  async archiveWorkOrder() {
    return { success: true, output: "" };
  }

  async findWorkOrder(name: string) {
    return this.records.get(name) ?? null;
  }

  async listWorkOrders() {
    return [...this.records.values()];
  }

  async saveWorkOrder(order: WorkOrderAggregate) {
    this.saved.push(order);
  }
}
