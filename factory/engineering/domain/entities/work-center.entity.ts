import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { WorkCenterSchema, type WorkCenterParams } from "../schemas/work-center.schema.ts";
import type { PartValueObject } from "../value-objects/part.value-object.ts";

export class WorkCenterEntity {
  readonly id!: string;
  readonly parts!: PartValueObject[];
  readonly waitsFor!: string[];

  constructor(props: WorkCenterParams) {
    validateSchema(this, WorkCenterSchema, props);
  }
}
