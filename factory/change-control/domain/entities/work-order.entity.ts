import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { WorkOrderSchema, type WorkOrderParams } from "../schemas/work-order.schema.ts";
import type { LineEntity } from "./line.entity.ts";

export class WorkOrderEntity {
  readonly name!: string;
  readonly process!: string;
  readonly builds!: boolean;
  readonly lines!: string[];

  constructor(props: WorkOrderParams) {
    validateSchema(this, WorkOrderSchema, props);
  }

  admits(line?: LineEntity): boolean {
    return line ? this.lines.includes(line.name) && !(line.legacy && this.builds) : this.builds;
  }
}
