import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { StandardSchema, type StandardParams } from "../schemas/standard.schema.ts";
import type { StandardIdParams } from "../schemas/standard-id.schema.ts";

export class StandardValueObject {
  readonly id!: StandardIdParams;
  readonly title!: string;

  constructor(props: StandardParams) {
    validateSchema(this, StandardSchema, props);
  }
}
