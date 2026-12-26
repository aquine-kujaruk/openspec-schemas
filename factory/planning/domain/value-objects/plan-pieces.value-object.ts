import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { PlanPiecesSchema, type PieceLinkParams, type PlanPiecesParams } from "../schemas/plan-pieces.schema.ts";

// What GitHub shows as written: fenced blocks, code spans, comments and link targets.
const LITERAL = /^[ \t>]*(?:(`{3,})[^`\n]*|(~{3,})[^\n]*)$[\s\S]*?(?:^[ \t>]*(?:\1|\2)[`~]*[ \t\r]*$|(?![\s\S]))|(?<!`)(`+)(?!`)(?:(?!\n[ \t\r]*\n)[\s\S])*?(?<!`)\3(?!`)|`+|<!--[\s\S]*?-->|\]\([^()\s]*\)|https?:\/\/[^\s<>()`]+/gm;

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
    const visible = text.replace(LITERAL, (literal) => literal.replace(/[^\n]/g, " "));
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

  /** The heading of each phase, which is what its issue and the link to its copy are called. */
  get titles(): string[] {
    return this.phases.map((phase, index) => /^### (.+)$/m.exec(phase)?.[1]?.trim() || `Phase ${index + 1}`);
  }

  /** What the plan says outside its phases, with a list of links where the phases stood. */
  own({ phases, specs }: { phases: PieceLinkParams[]; specs: PieceLinkParams[] }): string {
    const listed = (links: PieceLinkParams[]) =>
      links.map(({ title, path }) => `- [${title.replace(/[\\[\]]/g, "\\$&")}](${encodeURI(path)})`).join("\n");

    const lists = [
      ...(phases.length ? [listed(phases)] : []),
      ...(specs.length ? [`**Delta specs**\n\n${listed(specs)}`] : []),
    ];

    const said = lists.length
      ? `${this.head.trimEnd()}\n\n${lists.join("\n\n")}\n${this.tail && `\n${this.tail}`}`
      : `${this.head}${this.tail}`;

    return `${this.front ?? ""}${said}`;
  }
}
