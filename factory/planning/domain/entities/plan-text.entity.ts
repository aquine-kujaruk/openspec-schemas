import { parsePlan } from "../../../shared/domain/schemas/plan-document.schema.ts";
import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { PlanTextSchema, type PlanFeedbackParams, type PlanTextParams } from "../schemas/plan-text.schema.ts";

/** The sections that follow the open questions, whichever of them a plan has. */
const AFTER_QUESTIONS = ["Architecture decisions", "Procedures", "Screens", "Phases"];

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

  withFeedback({ source, says, phase, questions = [] }: PlanFeedbackParams): PlanTextEntity {
    const lines = this.text.split("\n");

    if (phase !== undefined) {
      const phases = PlanTextEntity.section(lines, "Phases");
      let current = 0;

      for (let i = phases?.start ?? lines.length; i < (phases?.end ?? 0); i++) {
        if (/^### Phase\b/.test(lines[i]!)) current++;
        if (current >= phase) lines[i] = lines[i]!.replace(/^(\s*[-*] )\[[xX]\]/, "$1[ ]");
      }
    }

    PlanTextEntity.append(lines, "Open questions", questions.map((question) => `- ${question}`), AFTER_QUESTIONS);
    PlanTextEntity.append(lines, "Feedback", [`- **${source}**: ${says}`], ["Next step"]);

    return new PlanTextEntity({ change: this.change, text: lines.join("\n") });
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
