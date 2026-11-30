import { validateSchema } from "../schemas/validation.schema.ts";
import { LineSchema, type LineParams } from "../schemas/line.schema.ts";
import type { LineNameParams } from "../schemas/line-name.schema.ts";
import type { ProcessNameParams } from "../schemas/process-name.schema.ts";
import type { LineRootsValueObject } from "../value-objects/line-roots.value-object.ts";

export class LineEntity {
  readonly name!: LineNameParams;
  readonly folder!: string;
  readonly process!: ProcessNameParams;
  readonly roots!: LineRootsValueObject;

  constructor(props: LineParams) {
    validateSchema(this, LineSchema, props);
  }
}
