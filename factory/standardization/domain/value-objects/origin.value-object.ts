import { tagsOf, tagsShownIn } from "../../../shared/domain/schemas/plan-document.schema.ts";
import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { OriginSchema, type OriginParams } from "../schemas/origin.schema.ts";

/** The change that last wrote a standing block: the name it was archived under and, in GitHub, the address of its plan. */
export class OriginValueObject {
  readonly name!: string;
  readonly url?: string;

  constructor(props: OriginParams) {
    validateSchema(this, OriginSchema, props);
  }

  /** The line of a standing block that holds its tags, hidden, after the link to the plan: a line that opens with a comment shows no link. */
  tagLine(tags: string[]): string {
    const hidden = `<!-- ${[`@origin:${this.name}`, ...tags].join(" ")} -->`;

    return this.url === undefined ? hidden : `From the plan [${this.name}](${this.url}). ${hidden}`;
  }

  /** The line of tags with this origin in place of the one it had, and the rest of its tags. */
  replacedIn(line: string): string {
    const kept = OriginValueObject.tagsIn(line).filter(({ name }) => name !== "origin");

    return this.tagLine(kept.map(({ name, value }) => value === undefined ? `@${name}` : `@${name}:${value}`));
  }

  /** The text of a decision or procedure file with this origin linked wherever it is plain. */
  linkedIn(text: string): string {
    return text.split("\n")
      .map((line) => this.isPlainIn(line) ? this.replacedIn(line) : line)
      .join("\n");
  }

  isOlderThan(name: string): boolean {
    return this.name < name;
  }

  /** True for a line of tags that names this origin and links no plan. */
  private isPlainIn(line: string): boolean {
    return tagsShownIn(line).startsWith("@") && !line.includes("](")
      && OriginValueObject.tagsIn(line).some(({ name, value }) => name === "origin" && value === this.name);
  }

  private static tagsIn(line: string) {
    return tagsOf(tagsShownIn(line).replaceAll("`", ""));
  }
}
