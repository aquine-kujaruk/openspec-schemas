import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { FeedbackSchema, type FeedbackProps } from "../schemas/feedback.schema.ts";

export class FeedbackValueObject {
  readonly from!: string;
  readonly names!: string;
  readonly says!: string;

  constructor(props: FeedbackProps) {
    validateSchema(this, FeedbackSchema, props);
  }
}
