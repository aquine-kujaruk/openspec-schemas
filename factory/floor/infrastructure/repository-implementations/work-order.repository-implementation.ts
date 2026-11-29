import type { WorkOrderRecordParams } from "../../../shared/domain/schemas/work-order-record.schema.ts";
import type { WorkOrderRepositoryInterface } from "../../application/repository-interfaces/work-order.repository-interface.ts";
import type { WorkOrderAggregate } from "../../domain/aggregates/work-order.aggregate.ts";
import { WorkOrderException } from "../../domain/exceptions/work-order.exceptions.ts";
import type { WorkOrderNameParams } from "../../../shared/domain/schemas/work-order-name.schema.ts";
import type { WorkOrderAdapterInterface } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";

export class WorkOrderRepositoryImplementation implements WorkOrderRepositoryInterface {
  private readonly files: WorkOrderAdapterInterface;

  constructor(files: WorkOrderAdapterInterface) {
    this.files = files;
  }

  listStarted(root: string) {
    return this.files.listStarted(root);
  }

  archiveWorkOrder(name: string, origin: string) {
    return this.files.archive(name, origin);
  }

  async findWorkOrder(name: WorkOrderNameParams): Promise<WorkOrderRecordParams | null> {
    try {
      return await this.files.readOrder(name);
    } catch (cause) {
      throw new WorkOrderException(`Could not read work order ${name}`, { cause });
    }
  }

  async listWorkOrders(): Promise<WorkOrderRecordParams[]> {
    const names = await this.files.listOrders();
    const orders = await Promise.all(names.map((value) => this.findWorkOrder(value)));

    return orders.filter((order) => order !== null);
  }

  async saveWorkOrder(order: WorkOrderAggregate): Promise<void> {
    await this.files.writeRelease(order.name, order.plan.releasedOn);
  }
}
