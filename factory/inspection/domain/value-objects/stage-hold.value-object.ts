import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { StageHoldSchema, type StageHoldParams } from "../schemas/stage-hold.schema.ts";

export class StageHoldValueObject {
  readonly held!: boolean;
  readonly reasons!: string[];

  constructor(props: StageHoldParams) {
    validateSchema(this, StageHoldSchema, props);
  }

  get allowed(): boolean {
    return !this.held;
  }
}
