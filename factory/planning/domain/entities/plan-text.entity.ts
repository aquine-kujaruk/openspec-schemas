import { parsePlan } from "../../../shared/domain/schemas/plan-document.schema.ts";
import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { PhaseUnknown } from "../exceptions/planning.exceptions.ts";
import { PlanTextSchema, type PlanFeedbackParams, type PlanTextParams } from "../schemas/plan-text.schema.ts";

/** The sections that follow the open questions, whichever of them a plan has. */
const AFTER_QUESTIONS = ["Architecture decisions", "Procedures", "Screens", "Phases"];

/** A task of a phase, after the workstream that does it when it names one. */
const TASK = /^\s*[-*] \[[ xX]\] (?:([^\s:]+): )?/;

/** The task that closes a phase. */
const VERIFYING = /^\s*[-*] \[[ xX]\] (?:[^\s:]+: )?verify the phase\b/;

export class PlanTextEntity {
  readonly change!: string;
  readonly text!: string;

  constructor(props: PlanTextParams) {
    validateSchema(this, PlanTextSchema, props);
  }

  static repairAction(approvedScope: boolean, determinateRule: boolean): string {
    if (!determinateRule) return "ask which outcome to require";
    if (!approvedScope) return "ask for the repair decision";

    return "track and test a separate repair";
  }

  document() {
    return parsePlan(this.text);
  }

  applyReadiness(assessment: { rule: string; message: string }[]): { rule: string; message: string }[] {
    const findings = [...assessment];
    const plan = this.document();

    if (!plan.approvedAt && !findings.some(({ rule }) => rule === "plan-approved"))
      findings.push({ rule: "plan-approved", message: "the person has not approved the plan" });

    if (plan.openQuestions.length && !findings.some(({ rule }) => rule.includes("question")))
      findings.push({ rule: "no-open-questions", message: "the plan lists open questions" });

    return findings;
  }

  withFeedback({ source, says, phase, questions = [], findings = [], reopens = [] }: PlanFeedbackParams): PlanTextEntity {
    const numbers = this.document().phases.map(({ number }) => number);

    if (phase !== undefined && !numbers.includes(phase))
      throw new PhaseUnknown(`the feedback names a phase the plan does not have; its phases are: ${numbers.join(", ") || "none"}`);

    const lines = this.text.split("\n");
    if (phase !== undefined && findings.length) PlanTextEntity.addRepairs(lines, phase, findings);

    for (const number of reopens) {
      for (const index of PlanTextEntity.tasksOf(lines, number)) {
        if (!findings.length || VERIFYING.test(lines[index]!)) lines[index] = lines[index]!.replace(/\[[xX]\]/, "[ ]");
      }
    }

    PlanTextEntity.append(lines, "Open questions", questions.map((question) => `- ${question}`), AFTER_QUESTIONS);
    PlanTextEntity.append(lines, "Feedback", [`- **${source}**: ${says}`], ["Next step"]);

    return new PlanTextEntity({ change: this.change, text: lines.join("\n") });
  }

  /** The lines of the tasks of a phase, by the number of its heading. */
  private static tasksOf(lines: string[], phase: number): number[] {
    const { start, end } = PlanTextEntity.section(lines, "Phases") ?? { start: 0, end: 0 };
    let current: number | undefined;

    return lines.flatMap((line, index) => {
      if (index < start || index >= end) return [];
      if (/^### /.test(line)) current = Number(/^### Phase (\d+)\b/.exec(line)?.[1]);

      return current === phase && TASK.test(line) ? [index] : [];
    });
  }

  /** One task per finding, before the one that verifies the phase, of the workstream that one names. */
  private static addRepairs(lines: string[], phase: number, findings: NonNullable<PlanFeedbackParams["findings"]>): void {
    const tasks = PlanTextEntity.tasksOf(lines, phase);
    const verifying = tasks.findLast((index) => VERIFYING.test(lines[index]!));
    const last = verifying ?? tasks.at(-1);
    if (last === undefined) return;

    const workstream = TASK.exec(lines[last]!)?.[1];
    const owner = workstream ? `${workstream}: ` : "";

    lines.splice(verifying ?? last + 1, 0, ...findings.map(({ finding, file }) =>
      `- [ ] ${owner}repair \`${file}\` so that the finding \`${finding}\` no longer holds, with a test that fails without the repair`));
  }

  private static section(
    lines: string[],
    title: string,
  ): { start: number; end: number } | undefined {
    const index = lines.findIndex(
      (line) => line.trim().toLowerCase() === `## ${title}`.toLowerCase(),
    );

    if (index === -1) return undefined;
    const next = lines.findIndex((line, i) => i > index && /^#{1,2} /.test(line));

    return { start: index + 1, end: next === -1 ? lines.length : next };
  }

  private static append(
    lines: string[],
    title: string,
    items: string[],
    before: string[],
  ): void {
    if (!items.length) return;
    let found = PlanTextEntity.section(lines, title);

    if (!found) {
      const headings = before.map((section) => `## ${section}`.toLowerCase());
      const anchor = lines.findIndex((line) => headings.includes(line.trim().toLowerCase()));

      const index = anchor === -1 ? lines.length : anchor;
      lines.splice(index, 0, `## ${title}`, "", "");
      found = PlanTextEntity.section(lines, title)!;
    }

    let end = found.end;
    while (end > found.start && !lines[end - 1]!.trim()) end--;
    lines.splice(end, 0, ...(end === found.start ? [""] : []), ...items);
  }
}
