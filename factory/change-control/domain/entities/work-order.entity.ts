import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { WorkOrderSchema, type WorkOrderProps } from "../schemas/work-order.schema.ts";
import type { LineEntity } from "./line.entity.ts";

export class WorkOrderEntity {
  readonly name!: string;
  readonly process!: string;
  readonly builds!: boolean;
  readonly line?: string;

  constructor(props: WorkOrderProps) {
    validateSchema(this, WorkOrderSchema, props);
  }

  admits(line?: LineEntity): boolean {
    return line ? this.line === line.name : this.builds;
  }
}
