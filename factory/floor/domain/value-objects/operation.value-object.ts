import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { OperationSchema, type OperationParams } from "../schemas/operation.schema.ts";
import type { WorkCenterId } from "../schemas/operation.schema.ts";

export class OperationValueObject {
  readonly workCenter?: WorkCenterId;
  readonly text!: string;
  readonly done!: boolean;

  constructor(props: OperationParams) {
    validateSchema(this, OperationSchema, props);
  }
}
