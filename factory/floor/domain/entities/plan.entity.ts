import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { PlanSchema, type PlanParams } from "../schemas/plan.schema.ts";
import type { DayParams } from "../schemas/day.schema.ts";
import type { DecisionValueObject } from "../value-objects/decision.value-object.ts";
import type { StageEntity } from "./stage.entity.ts";

export class PlanEntity {
  readonly stages!: StageEntity[];
  readonly decisions!: DecisionValueObject[];
  readonly openQuestions!: string[];
  readonly releasedOn?: DayParams;

  constructor(props: PlanParams) {
    validateSchema(this, PlanSchema, props);
  }
}
