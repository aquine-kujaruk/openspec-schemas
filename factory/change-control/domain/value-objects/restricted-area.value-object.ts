import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { RestrictedAreaSchema, type RestrictedAreaProps } from "../schemas/restricted-area.schema.ts";

export class RestrictedAreaValueObject {
  readonly name!: string;
  readonly paths!: string[];
  readonly guidance!: string;

  constructor(props: RestrictedAreaProps) {
    validateSchema(this, RestrictedAreaSchema, props);
  }

  covers(path: string): boolean {
    return this.paths.some((root) => path === root || path.startsWith(`${root}/`));
  }
}
