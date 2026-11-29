import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { DecisionSchema, type DecisionParams } from "../schemas/decision.schema.ts";
import type { DecidedByParams } from "../schemas/decision.schema.ts";

export class DecisionValueObject {
  readonly text!: string;
  readonly by!: DecidedByParams;

  constructor(props: DecisionParams) {
    validateSchema(this, DecisionSchema, props);
  }
}
