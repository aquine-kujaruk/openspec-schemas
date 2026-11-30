import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { DrawingRevisionSchema, type DrawingRevisionParams } from "../schemas/drawing-revision.schema.ts";
import type { DrawingPath, RequirementChangeParams } from "../schemas/drawing-revision.schema.ts";

export class DrawingRevisionValueObject {
  readonly drawing!: DrawingPath;
  readonly requirements!: RequirementChangeParams[];

  constructor(props: DrawingRevisionParams) {
    validateSchema(this, DrawingRevisionSchema, props);
  }
}
