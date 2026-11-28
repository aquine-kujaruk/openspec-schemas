import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { LineSchema, type LineProps } from "../schemas/line.schema.ts";

export class LineEntity {
  readonly folder!: string;
  readonly name!: string;
  readonly roots!: string[];
  readonly acceptance!: string;

  constructor(props: LineProps) {
    validateSchema(this, LineSchema, props);
  }

  occupies(path: string): boolean {
    return this.folder === "." || this.within(path, this.folder);
  }

  makes(path: string): boolean {
    return this.roots.some((root) => this.within(path, root));
  }

  private within(path: string, folder: string): boolean {
    return path === folder || path.startsWith(`${folder}/`);
  }
}
