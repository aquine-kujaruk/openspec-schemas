import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { RestrictedAreaSchema, type RestrictedAreaParams } from "../schemas/restricted-area.schema.ts";

export class RestrictedAreaValueObject {
  readonly name!: string;
  readonly paths!: string[];
  readonly guidance!: string;

  constructor(props: RestrictedAreaParams) {
    validateSchema(this, RestrictedAreaSchema, props);
  }

  covers(path: string): boolean {
    return this.paths.some((root) => path === root || path.startsWith(`${root}/`));
  }
}
