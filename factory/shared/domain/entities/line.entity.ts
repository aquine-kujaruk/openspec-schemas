import { validateSchema } from "../schemas/validation.schema.ts";
import { LineSchema, type LineParams } from "../schemas/line.schema.ts";
import type { LineRootsValueObject } from "../value-objects/line-roots.value-object.ts";

export class LineEntity {
  readonly name!: string;
  readonly folder!: string;
  readonly process!: string;
  readonly roots!: LineRootsValueObject;

  constructor(props: LineParams) {
    validateSchema(this, LineSchema, props);
  }
}
