import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { SampleSchema, type SampleParams, type DefectParams } from "../schemas/sample.schema.ts";
import type { StandardIdParams } from "../schemas/standard-id.schema.ts";

export class SampleValueObject {
  readonly standard!: StandardIdParams;
  readonly files!: Map<string, string>;
  readonly expected!: DefectParams[];

  constructor(props: SampleParams) {
    validateSchema(this, SampleSchema, props);
  }
}
