import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { FeedbackSchema, type FeedbackParams } from "../schemas/feedback.schema.ts";

export class FeedbackValueObject {
  readonly from!: string;
  readonly names!: string;
  readonly says!: string;

  constructor(props: FeedbackParams) {
    validateSchema(this, FeedbackSchema, props);
  }
}
