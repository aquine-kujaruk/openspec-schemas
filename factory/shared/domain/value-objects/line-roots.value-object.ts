import { validateSchema } from "../schemas/validation.schema.ts";
import { LineRootsSchema, type LineRootsParams } from "../schemas/line-roots.schema.ts";

export class LineRootsValueObject {
  readonly modules!: string;
  readonly modulePackages!: boolean;
  readonly productSpecs!: string;
  readonly entry!: string[];
  readonly acceptance!: string;
  readonly unit!: string;
  readonly integration!: string;
  readonly e2e!: string;
  readonly ignore!: string[];
  readonly base?: string[];
  readonly allowUnmatched?: string[];

  constructor(props: LineRootsParams) {
    validateSchema(this, LineRootsSchema, props);
  }
}
