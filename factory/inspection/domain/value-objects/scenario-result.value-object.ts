import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { ScenarioResultSchema, type ScenarioResultParams } from "../schemas/scenario-result.schema.ts";

export class ScenarioResultValueObject {
  readonly spec!: string;
  readonly requirement!: string;
  readonly scenario!: string;
  readonly result!: ScenarioResultParams["result"];
  readonly vouchedBy?: ScenarioResultParams["vouchedBy"];

  constructor(props: ScenarioResultParams) {
    validateSchema(this, ScenarioResultSchema, props);
  }
}
