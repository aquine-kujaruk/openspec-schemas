import { headingsOf, type PlanParams } from "../../../shared/domain/schemas/plan-document.schema.ts";
import type { RouteStageParams } from "../../../shared/domain/schemas/route.schema.ts";
import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { StageBriefSchema, type StageBriefParams } from "../schemas/stage-brief.schema.ts";

type Phase = PlanParams["phases"][number];

/** A file of the change a text links, or a spike a tag names: an address, a heading and another change are none. */
const FILE_LINKED = /\]\((?![a-z][a-z+.-]*:|#|\.\.\/|\/)([^)\s#]+)|@spike:([^\s`]+)/gi;

/** What whoever builds one phase reads, and nothing of the rest of the change. */
export class StageBriefValueObject {
  readonly change!: string;
  readonly phase!: StageBriefParams["phase"];
  readonly product?: string;
  readonly workstream?: string;
  readonly skill?: string;
  readonly text!: string;
  readonly reads!: StageBriefParams["reads"];
  readonly specs!: StageBriefParams["specs"];
  readonly files!: string[];
  readonly checks!: string[];
  readonly closes?: string;

  constructor(props: StageBriefParams) {
    validateSchema(this, StageBriefSchema, props);
  }

  static from({ stage, plan, ...given }: Pick<StageBriefParams, "change" | "skill" | "specs" | "checks"> & { stage: RouteStageParams; plan: PlanParams }): StageBriefValueObject {
    const phaseOf = (number: number): Phase => plan.phases.find((phase) => phase.number === number)!;
    const { number, title, product, workstream, reads } = stage;
    const { written, tasks } = phaseOf(number);

    return new StageBriefValueObject({
      ...given, phase: { number, title }, product, workstream, text: written.trim(),
      reads: reads.map(({ phase, heading }) => ({ phase, title: phaseOf(phase).title, heading, text: this.cut(phaseOf(phase), heading) })),
      files: [...new Set([...written.replace(/`[^`\n]*`/g, "").matchAll(FILE_LINKED)].map(([, linked, spike]) => (linked ?? spike)!))],
      closes: /`([^`]+)`/.exec(tasks.at(-1)?.text ?? "")?.[1],
    });
  }

  /** The command that checks each module of a phase after a task. */
  static commandsOf(moduleChecks: { scope: string; modules: string[] }[]): string[] {
    return moduleChecks.flatMap(({ scope, modules }) => modules.map((module) => `pnpm exec vp run --filter "...@${scope}/${module}" check`));
  }

  /** The section a heading of a phase opens, up to the next one of its level; for the heading of the phase, what it says before its first section. */
  private static cut({ title, written }: Phase, heading: string): string {
    const lines = written.split("\n");
    const headings = headingsOf(written);
    if (heading === title) return lines.slice(0, headings[0]?.line).join("\n").trim();

    const opened = headings.find((found) => found.title === heading);
    if (!opened) return "";

    return lines.slice(opened.line, headings.find(({ line, level }) => line > opened.line && level <= opened.level)?.line).join("\n").trim();
  }

  /** The phase, then what it reads, then its delta specs, as one Markdown text. */
  toMarkdown(): string {
    const facts = [
      `Change: ${this.change}`,
      ...(this.product ? [`Product: ${this.product}`] : []),
      ...(this.workstream ? [`Workstream: ${this.workstream}`] : []),
      ...(this.skill ? [`Skill: ${this.skill}`] : []),
      ...this.files.map((file) => `File of the change: ${file}`),
      ...this.checks.map((check) => `Check after each task: \`${check}\``),
      ...(this.closes ? [`Closes with: \`${this.closes}\``] : []),
    ];

    const reads = this.reads.map(({ title, heading, text }) => `### From ${title}\n\n${heading === title ? text : text.replace(/^#+ /, "#### ")}`);
    const specs = this.specs.map(({ path, text }) => `### ${path}\n\n${text.trim()}`);

    return [
      `# ${this.phase.title}`, facts.map((fact) => `- ${fact}`).join("\n"), this.text,
      ...(reads.length ? ["## What it reads from other phases", ...reads] : []),
      ...(specs.length ? ["## Its delta specs", ...specs] : []),
    ].join("\n\n") + "\n";
  }
}
