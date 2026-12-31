import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { PlanSchema, type PlanParams } from "../schemas/plan.schema.ts";
import type { DecisionValueObject } from "../value-objects/decision.value-object.ts";
import type { StageEntity } from "./stage.entity.ts";

export class PlanEntity {
  readonly stages!: StageEntity[];
  readonly decisions!: DecisionValueObject[];
  readonly openQuestions!: string[];
  readonly releasedOn?: string;

  constructor(props: PlanParams) {
    validateSchema(this, PlanSchema, props);
  }

  stageNumbered(number: number): StageEntity | undefined {
    return this.stages.find((stage) => stage.number === number);
  }
}
