import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { StandardSchema, type StandardParams } from "../schemas/standard.schema.ts";

export class StandardValueObject {
  readonly id!: string;
  readonly title!: string;

  constructor(props: StandardParams) {
    validateSchema(this, StandardSchema, props);
  }
}
