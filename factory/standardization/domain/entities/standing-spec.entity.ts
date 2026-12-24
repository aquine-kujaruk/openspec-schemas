import { deltaRequirementsOf, isRequirementTagLine, tagsOf } from "../../../shared/domain/schemas/plan-document.schema.ts";
import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { StandingSpecSchema, type StandingSpecParams } from "../schemas/standing-spec.schema.ts";
import type { OriginValueObject } from "../value-objects/origin.value-object.ts";

const HEADING = /^### Requirement: (.+)$/;
const RENAMED_TO = /^\s*[-*]?\s*TO:\s*`?### Requirement: (.+?)`?\s*$/gm;
const ORIGIN = /\s*(?:\[`@origin:[^`]*`\]\([^()\s]*\)|`@origin:[^`]*`)/g;

/** A standing spec; its path is its identity, and the delta specs of that path go to it. */
export class StandingSpecEntity {
  readonly path!: string;
  readonly text!: string;

  constructor(props: StandingSpecParams) {
    validateSchema(this, StandingSpecSchema, props);
  }

  /** The requirements a delta spec adds, rewrites or renames, by the name they stand under. */
  static requirementsIn(delta: string): string[] {
    return [...deltaRequirementsOf(delta).map(({ name }) => name), ...[...delta.matchAll(RENAMED_TO)].map((match) => match[1]!)];
  }

  /** The spec with the origin on each named requirement; `keepNewer` leaves the ones a later change wrote. */
  stamped(names: string[], origin: OriginValueObject, { keepNewer = false } = {}): StandingSpecEntity {
    const lines = this.text.split("\n");
    const result: string[] = [];
    let fenced = false;

    for (let index = 0; index < lines.length; index++) {
      const line = lines[index]!;
      result.push(line);
      if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;

      const name = fenced ? undefined : HEADING.exec(line)?.[1]?.trim();
      if (name === undefined || !names.includes(name)) continue;

      const next = lines.findIndex((candidate, position) => position > index && candidate.trim() !== "");
      const tags = next !== -1 && isRequirementTagLine(lines[next]!) ? lines[next]! : undefined;

      if (tags === undefined) {
        result.push("", origin.requirementTag);
        continue;
      }

      result.push(...lines.slice(index + 1, next), this.tagged(tags, origin, keepNewer));
      index = next;
    }

    return new StandingSpecEntity({ path: this.path, text: result.join("\n") });
  }

  private tagged(line: string, origin: OriginValueObject, keepNewer: boolean): string {
    const written = tagsOf(line.replaceAll("`", "")).find((tag) => tag.name === "origin")?.value;
    if (keepNewer && written !== undefined && origin.isOlderThan(written)) return line;

    return `${line.replace(ORIGIN, "")} ${origin.requirementTag}`.trim();
  }
}
