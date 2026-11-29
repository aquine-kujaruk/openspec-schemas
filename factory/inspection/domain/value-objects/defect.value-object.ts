import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { DefectSchema, type DefectParams } from "../schemas/defect.schema.ts";

export class DefectValueObject {
  readonly file!: string;
  readonly standard!: string;
  readonly tool!: string;

  constructor(props: DefectParams) {
    validateSchema(this, DefectSchema, props);
  }
}
