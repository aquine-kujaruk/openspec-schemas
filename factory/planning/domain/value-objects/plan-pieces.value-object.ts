import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { PlanPiecesSchema, type PieceLinkParams, type PlanPiecesParams } from "../schemas/plan-pieces.schema.ts";

// What GitHub shows as written: fenced blocks, code spans, comments and link targets, with what a published link keeps of the one written.
const LITERAL = /^[ \t>]*(?:(`{3,})[^`\n]*|(~{3,})[^\n]*)$[\s\S]*?(?:^[ \t>]*(?:\1|\2)[`~]*[ \t\r]*$|(?![\s\S]))|(?<!`)(`+)(?!`)(?:(?!\n[ \t\r]*\n)[\s\S])*?(?<!`)\3(?!`)|`+|<!--[\s\S]*?-->|\]\([^()\s]*(?: "factory:[^"\n]*")?\)|\]<span><\/span>\([^()\s]*, not in GitHub yet\)|https?:\/\/[^\s<>()`]+/gm;

/** A plan cut where its phases start: publishing puts each piece in an issue, and reading gives each a copy. Joined in order, the pieces give the plan back byte for byte. */
export class PlanPiecesValueObject {
  readonly front?: string;
  readonly head!: string;
  readonly phases!: string[];
  readonly tail!: string;

  constructor(props: PlanPiecesParams) {
    validateSchema(this, PlanPiecesSchema, props);
  }

  static from(plan: string): PlanPiecesValueObject {
    const front = /^---\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/.exec(plan)?.[0];
    const text = plan.slice(front?.length ?? 0);
    const visible = PlanPiecesValueObject.masked(text);
    const starts: number[] = [];
    let end = text.length;
    let inPhases = false;

    for (const heading of visible.matchAll(/^(#{1,3}) [^\n]*$/gm)) {
      if (heading[1]!.length < 3) {
        if (starts.length) {
          end = heading.index;
          break;
        }

        inPhases = heading[0].trim().toLowerCase() === "## phases";
      } else if (inPhases && /^### Phase\b/.test(heading[0])) starts.push(heading.index);
    }

    return new PlanPiecesValueObject({
      front,
      head: text.slice(0, starts[0] ?? text.length),
      phases: starts.map((start, index) => text.slice(start, starts[index + 1] ?? end)),
      tail: starts.length ? text.slice(end) : "",
    });
  }

  /** What a text shows as written, in the order it reads: nothing in it is a heading, a mention or a number. */
  static literalsOf(text: string): RegExpExecArray[] {
    return [...text.matchAll(LITERAL)];
  }

  /** The text with each thing it shows as written edited, given what stands since the one before. */
  static edited(text: string, edit: (literal: string, before: string) => string): string {
    let result = "";
    let read = 0;

    for (const literal of PlanPiecesValueObject.literalsOf(text)) {
      const before = text.slice(read, literal.index);
      result += before + edit(literal[0], before);
      read = literal.index + literal[0].length;
    }

    return result + text.slice(read);
  }

  /** The headings of a text, as they are written. */
  static headingsOf(text: string): string[] {
    return [...PlanPiecesValueObject.masked(text).matchAll(/^(#{1,6} )[^\n]*$/gm)]
      .map((heading) => text.slice(heading.index + heading[1]!.length, heading.index + heading[0].length).trim());
  }

  /** The text with everything shown as written blanked out, each character in its place. */
  private static masked(text: string): string {
    return text.replace(LITERAL, (literal) => literal.replace(/[^\n]/g, " "));
  }

  /** What the plan says before its first section, where whoever opens it learns what it is about. */
  get opening(): string {
    const section = /^## /m.exec(PlanPiecesValueObject.masked(this.head))?.index;

    return this.head.slice(0, section);
  }

  /** What the plan says from its first section to its phases. */
  get sections(): string {
    return this.head.slice(this.opening.length);
  }

  /** The heading of each phase, which is what its issue and the link to its copy are called. */
  get titles(): string[] {
    return this.phases.map((phase, index) => /^### (.+)$/m.exec(phase)?.[1]?.trim() || `Phase ${index + 1}`);
  }

  /** What the plan says outside its phases, with the links to its phases and delta specs right after its opening. */
  own({ phases, specs }: { phases: PieceLinkParams[]; specs: PieceLinkParams[] }): string {
    const listed = (links: PieceLinkParams[]) =>
      links.map(({ title, path }) => `- [${title.replace(/[\\[\]]/g, "\\$&")}](${encodeURI(path)})`).join("\n");

    const lists = [
      ...(phases.length ? [listed(phases)] : []),
      ...(specs.length ? [`**Delta specs**\n\n${listed(specs)}`] : []),
    ];

    const rest = `${this.sections}${this.tail}`;

    const said = lists.length
      ? `${this.opening.trimEnd()}\n\n${lists.join("\n\n")}\n${rest && `\n${rest}`}`
      : `${this.head}${this.tail}`;

    return `${this.front ?? ""}${said}`;
  }
}
