import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { GaugeSchema, type GaugeParams } from "../schemas/gauge.schema.ts";

export class GaugeValueObject {
  readonly drawing!: string;
  readonly file!: string;

  constructor(props: GaugeParams) {
    validateSchema(this, GaugeSchema, props);
  }
}
