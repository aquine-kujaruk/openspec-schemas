// Synced by feat2test. Matching step implementations are preserved.

import { expect } from "vitest";
import { PlanTextEntity } from "../../domain/entities/plan-text.entity.ts";
import { RaiseFeedbackUseCase } from "../../application/use-cases/raise-feedback.use-case.ts";
import { ValidateWorkOrderUseCase } from "../../application/use-cases/validate-work-order.use-case.ts";
import { InMemoryFeedbackRepository } from "./repositories/in-memory-feedback.repository.ts";
import { InMemoryWorkOrderValidationRepository } from "./repositories/in-memory-work-order-validation.repository.ts";

const section = (plan: string, heading: string): string =>
  plan.split(`\n## ${heading}\n`)[1]?.split("\n## ")[0] ?? "";

const listItems = (text: string): string[] => text.split("\n").filter((line) => line.startsWith("- "));

const completedPhases = (plan: string): number[] =>
  section(plan, "Phases").split(/^### Phase /m).slice(1).flatMap((phase, index) => {
    const tasks = listItems(phase);

    return tasks.length && tasks.every((task) => /^- \[[xX]\]/.test(task)) ? [index + 1] : [];
  });

const FIVE = ["app-domain", "infrastructure", "adapters", "backend-framework", "modules"];
const CORE = FIVE.slice(0, 3);

/** The tasks of a phase, as its plan lists them. */
const tasksOf = (plan: string, phase: number): string[] => listItems(section(plan, "Phases").split(/^### Phase /m)[phase] ?? "");

const planOf = (name: string, phases: boolean[], previousEntries: number, workstreams: string[] = []): string =>
  [
    `---\nname: ${name}\napproved_at: 2026-11-12\n---`,
    `# ${name}`,
    "## Goal\n\nOrders can be listed.",
    "## Decisions",
    "## Open questions",
    "## Architecture decisions",
    "## Procedures",
    "## Phases",
    ...phases.map((done, i) => {
      const task = (text: string) => `- [${done ? "x" : " "}] ${text}`;

      return [
        `### Phase ${i + 1}: Step ${i + 1} works`,
        task(`${workstreams[i] ?? "app-domain"}: build step ${i + 1}`),
        task(`${workstreams[i] ?? "modules"}: verify the phase`),
      ].join("\n\n");
    }),
    "## Feedback",
    ...Array.from({ length: previousEntries }, (_item, i) => `- **the person**: earlier entry ${i + 1}`),
    "## Next step",
  ].join("\n\n");

export function createSteps() {
  const repository = new InMemoryFeedbackRepository();
  const validation = new InMemoryWorkOrderValidationRepository();
  validation.seed(async (name) => repository.activeNames().includes(name) ? repository.readPlan(name) : null);

  const pull = new RaiseFeedbackUseCase(repository);
  const validate = new ValidateWorkOrderUseCase(validation);
  let count = 1;
  let about = "add-orders";
  let entries = 0;
  let done: number[] = [];
  let named: number | undefined;
  let decisions = 0;
  let approvedScope = false;
  let determinateRule = false;
  let action: string;
  let found: { finding: string; file: string }[] = [];

  const seedFive = () => repository.seed(about, planOf(about, FIVE.map((_workstream, index) => done.includes(index + 1)), entries, FIVE));

  const sectionHolds = async (change: string, title: string, entries: string): Promise<void> => {
    expect(change).toBe(about);
    expect(listItems(section(await repository.readPlan(change), title))).toHaveLength(Number(entries));
  };

  return {
    // Context
    activeChangesAmong(activeBefore: string, change: string): void {
      count = Number(activeBefore);
      about = change;
    },
    planFeedbackEntriesBefore(change: string, entriesBefore: string): void {
      expect(change).toBe(about);
      entries = Number(entriesBefore);
    },
    reviewerRepairAuthority(authority: string): void {
      approvedScope = authority === "repair in the owned repo";
    },
    standingRuleGives(rule: string): void {
      determinateRule = rule === "one specified outcome";
    },
    feedbackNeedsDecisions(open: string): void {
      decisions = Number(open);
    },
    changeOfFivePhases(): void {
      repository.seedTopology({ "backend-framework": CORE, modules: FIVE.slice(0, 4) });
    },
    phasesDoneBefore(doneBefore: string): void {
      done = doneBefore === "none" ? [] : doneBefore.split(", ").map(Number);
    },
    feedbackNamesPhase(phase: string): void {
      named = Number(phase);
    },
    everyTaskTicked(): void {
      done = FIVE.map((_workstream, index) => index + 1);
    },

    // Action
    async takeInFeedback(source: string, change: string): Promise<void> {
      const phases = Array.from(
        { length: Math.max(2, named ?? 0, ...done) },
        (_item, i) => done.includes(i + 1),
      );

      repository.seed(about, planOf(about, phases, entries));

      for (let i = 1; i < count; i++) {
        const other = `other-${i}`;
        repository.seed(other, planOf(other, [false], 0));
      }

      await pull.execute(change, {
        source,
        says: "the list must come newest first",
        phase: named,
        questions: Array.from(
          { length: decisions },
          (_item, i) => `Which order wins a tie ${i + 1}?`,
        ),
      });
    },
    takeReviewerFinding(): void {
      action = PlanTextEntity.repairAction(approvedScope, determinateRule);
    },
    async takeInFeedbackAbout(source: string): Promise<void> {
      seedFive();
      await pull.execute(about, { source, says: "the list must come newest first", phase: named });
    },
    async takeInFindingsOnPhaseTwo(findings: string): Promise<void> {
      seedFive();
      found = Array.from({ length: Number(findings) }, (_item, i) => ({ finding: `interleaving-${i + 1}`, file: `src/orders/infrastructure/order-${i + 1}.repository.ts` }));
      await pull.execute(about, { source: "the verify phase", says: "the findings of phase 2 stand", phase: 2, findings: found });
    },

    // Outcome
    activeChangesAfter(activeAfter: string): void {
      expect(repository.activeNames()).toHaveLength(Number(activeAfter));
    },
    async planFeedbackEntriesAfter(change: string, entriesAfter: string): Promise<void> {
      await sectionHolds(change, "Feedback", entriesAfter);
    },
    reviewerFindingAction(next: string): void {
      expect(action).toBe(next);
    },
    async planListsOpenQuestions(change: string, open: string): Promise<void> {
      await sectionHolds(change, "Open questions", open);
    },
    async validationReportsChange(readiness: string): Promise<void> {
      const verdict = await validate.execute(about);
      expect(verdict.ready ? "ready" : "not ready", JSON.stringify(verdict)).toBe(readiness);
    },
    async phasesDoneAfter(doneAfter: string): Promise<void> {
      const still = completedPhases(await repository.readPlan(about));
      expect(still.join(", ") || "none").toBe(doneAfter);
    },
    async phaseTwoHoldsNewTasks(added: string): Promise<void> {
      const [built, ...rest] = tasksOf(await repository.readPlan(about), 2);
      const verifying = rest.pop();

      expect([built, verifying]).toEqual(["- [x] infrastructure: build step 2", "- [ ] infrastructure: verify the phase"]);
      expect(rest).toHaveLength(Number(added));

      expect(rest).toEqual(found.map(({ finding, file }) =>
        `- [ ] infrastructure: repair \`${file}\` so that the finding \`${finding}\` no longer holds, with a test that fails without the repair`));
    },
    async phaseFourUnchecked(unchecked: string): Promise<void> {
      const plan = await repository.readPlan(about);
      const pending = tasksOf(plan, 4).filter((task) => task.startsWith("- [ ]"));

      expect(pending).toHaveLength(Number(unchecked));
      expect(pending).toEqual(["- [ ] backend-framework: verify the phase"]);
      expect(completedPhases(plan)).toEqual([1, 3]);
    },
  };
}
