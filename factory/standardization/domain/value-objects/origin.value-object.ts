import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { OriginSchema, type OriginParams } from "../schemas/origin.schema.ts";

/** The change that last wrote a standing block: the name it was archived under and, in GitHub, the address of its plan. */
export class OriginValueObject {
  readonly name!: string;
  readonly url?: string;

  constructor(props: OriginParams) {
    validateSchema(this, OriginSchema, props);
  }

  /** As the tag line of a decision or a procedure holds it. */
  get tag(): string {
    return this.linked(`@origin:${this.name}`);
  }

  /** As the tag line of a requirement holds it. */
  get requirementTag(): string {
    return this.linked(`\`@origin:${this.name}\``);
  }

  /** The text of a decision or procedure file with this origin linked wherever it is plain. */
  linkedIn(text: string): string {
    return text.split("\n")
      .map((line) => line.startsWith("@") ? line.split(" ").map((tag) => tag === `@origin:${this.name}` ? this.tag : tag).join(" ") : line)
      .join("\n");
  }

  isOlderThan(name: string): boolean {
    return this.name < name;
  }

  private linked(tag: string): string {
    return this.url === undefined ? tag : `[${tag}](${this.url})`;
  }
}
