import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { WorkCenterSchema, type WorkCenterParams } from "../schemas/work-center.schema.ts";
import type { WorkCenterIdParams } from "../schemas/work-center-id.schema.ts";
import type { PartValueObject } from "../value-objects/part.value-object.ts";

export class WorkCenterEntity {
  readonly id!: WorkCenterIdParams;
  readonly parts!: PartValueObject[];
  readonly waitsFor!: WorkCenterIdParams[];

  constructor(props: WorkCenterParams) {
    validateSchema(this, WorkCenterSchema, props);
  }
}
