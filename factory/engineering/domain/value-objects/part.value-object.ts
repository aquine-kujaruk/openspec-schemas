import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { PartSchema, type PartParams } from "../schemas/part.schema.ts";
import type { StandardValueObject } from "../value-objects/standard.value-object.ts";

export class PartValueObject {
  readonly name!: string;
  readonly standards!: StandardValueObject[];

  constructor(props: PartParams) {
    validateSchema(this, PartSchema, props);
  }
}
