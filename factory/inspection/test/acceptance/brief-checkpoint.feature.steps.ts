// Synced by feat2test. Matching step implementations are preserved.

import { expect } from "vitest";
import { BriefCheckpointUseCase } from "../../application/use-cases/brief-checkpoint.use-case.ts";
import type { CheckpointBriefParams, FindingsBriefParams } from "../../domain/schemas/checkpoint.schema.ts";
import { answeredIn, cellsOver, foundIn } from "../unit/domain/checkpoints.fixture.ts";
import { InMemoryCheckpointRepository } from "./repositories/in-memory-checkpoint.repository.ts";

const CHANGE = "add-orders";
const CODE = "code-follows-plan";
const INVOICE = "src/billing/domain/entities/invoice.entity.ts";
const useCaseFile = (name: string) => `src/billing/application/use-cases/${name}.use-case.ts`;
const USE_CASES = ["pay-invoice", "send-invoice", "void-invoice", "list-invoices"].map(useCaseFile);

const numbered = (count: number, name: string) => Array.from({ length: count }, (_item, index) => `${name} ${index + 1}`);

/** What the change holds of each kind of unit, and the checkpoint of the family that reads over it. */
const UNITS: Record<string, { checkpoint: string; units: string[] }> = {
  "the requirements": { checkpoint: CODE, units: numbered(3, "requirement") },
  "the scenarios": { checkpoint: "tests-prove-plan", units: numbered(5, "scenario") },
  "the changed use case files": { checkpoint: CODE, units: USE_CASES },
  "the changed route files": { checkpoint: CODE, units: ["src/billing/framework/handlers/billing.routes.ts", "src/orders/framework/handlers/orders.routes.ts"] },
  "the steps of the walk": { checkpoint: "walk", units: numbered(6, "local-walk@local step") },
};

export function createSteps() {
  const checkpoints = new InMemoryCheckpointRepository();
  const useCase = new BriefCheckpointUseCase(checkpoints);
  let subject: { checkpoint: string; family: string } = { checkpoint: CODE, family: "interleaving" };
  let outcome: Awaited<ReturnType<BriefCheckpointUseCase["execute"]>>;

  const brief = async (checkpoint: string, family?: string) => {
    outcome = await useCase.execute(CHANGE, checkpoint, { family });
  };

  const briefed = (): CheckpointBriefParams => {
    expect(outcome).toHaveProperty("cells");

    return outcome as CheckpointBriefParams;
  };

  const holdFirst = () => {
    checkpoints.hold("certificates", "tasks", "scenarios");
    checkpoints.seed({ cells: { [CODE]: [...cellsOver("spec-gap", numbered(3, "requirement")), ...cellsOver("interleaving", USE_CASES, 4)] } });
  };

  return {
    // Context
    builtChangeWithUnits(): void {
      checkpoints.hold("certificates", "tasks", "scenarios");
    },
    familyAsksOver(family: string, questions: string, units: string): void {
      expect(Object.keys(UNITS)).toContain(units);
      const { checkpoint, units: read } = UNITS[units]!;
      subject = { checkpoint, family };
      checkpoints.seed({ cells: { [checkpoint]: cellsOver(family, read, Number(questions)) } });
    },
    firstCheckpointsHold(): void {
      holdFirst();
    },
    certificatesCheckpointIs(state: string): void {
      holdFirst();
      if (state !== "passed") checkpoints.forget("certificates");
      if (state === "failed") checkpoints.kept.set("certificates", answeredIn(CHANGE, "certificates", [], { state: "failed" }));
    },
    familyWithOpenCells(cells: string): void {
      holdFirst();
      subject = { checkpoint: "tests-prove-plan", family: "hollow-test" };
      checkpoints.seed({ cells: { "tests-prove-plan": cellsOver("hollow-test", numbered(Number(cells) / 3, "scenario"), 3) } });
    },
    findingsNotJudged(): void {
      holdFirst();
      const cells = cellsOver("interleaving", USE_CASES, 4);
      const found = [cells[0]!, cells[1]!, cells[4]!].map((cell, index) => foundIn(cell, { finding: `interleaving-${index + 1}` }));
      const warning = foundIn(cells[0]!, { finding: "audit-1", family: "audit", cell: "domain-1" });
      checkpoints.kept.set(CODE, answeredIn(CHANGE, CODE, cells, { findings: found }));
      checkpoints.kept.set("audit", answeredIn(CHANGE, "audit", [], { findings: [warning] }));
    },
    roundOneClosedWith(closed: string): void {
      checkpoints.hold("certificates", "tasks", "scenarios");
      const cells = cellsOver("interleaving", USE_CASES, 4);
      const stood = foundIn(cells[0]!, { verdict: "stands", proof: "pay it twice" });
      const refuted = foundIn(cells[4]!, { finding: "interleaving-2", verdict: "refuted", reason: "not reproduced", proof: "it was sent twice and kept once" });

      const findings = { "no finding": [], "one finding that stood, in one cell": [stood], "one finding that stood and one refuted": [stood, refuted] }[closed]!;
      expect(findings).toBeDefined();
      checkpoints.seed({ cells: { [CODE]: cells }, imports: { [USE_CASES[1]!]: [INVOICE], [USE_CASES[2]!]: [INVOICE] } });
      checkpoints.kept.set(CODE, answeredIn(CHANGE, CODE, cells, { state: findings.length ? "failed" : "passed", findings }));
      if (!findings.length) checkpoints.hold(CODE);
    },
    editSince(edit: string): void {
      const files: Record<string, string | undefined> = {
        "nothing changed": undefined,
        "the use case file of that cell changed": USE_CASES[0],
        "the use case file of the first changed": USE_CASES[0],
        "a domain file that two of the use case files import changed": INVOICE,
        "a file of the product that none of the four reaches changed": "src/orders/domain/entities/order.entity.ts",
      };

      expect(Object.keys(files)).toContain(edit);
      const file = files[edit];
      if (file) checkpoints.edit(["code", "product"], file);
    },

    // Action
    async briefCheckpoint(): Promise<void> {
      await brief(subject.checkpoint, subject.family);
    },
    async askBriefOf(asked: string): Promise<void> {
      const [checkpoint, family] = asked.split(", ");
      await brief(checkpoint!, family === "with no family" ? undefined : family?.replace("family ", ""));
    },
    async askBriefOfSpecGap(): Promise<void> {
      await brief(CODE, "spec-gap");
    },
    async askBriefWithNoPart(): Promise<void> {
      await brief(subject.checkpoint, subject.family);
    },
    async askBriefOfFinding(finding: string, checkpoint: string): Promise<void> {
      outcome = await useCase.execute(CHANGE, checkpoint, { findings: [finding] });
    },
    async askBriefOfInterleaving(): Promise<void> {
      await brief(CODE, "interleaving");
    },

    // Outcome
    briefHoldsCells(cells: string): void {
      expect(briefed().cells).toHaveLength(Number(cells));
      expect(briefed()).toMatchObject({ round: 1, pass: 1, answers: `pnpm exec factory checkpoint answer ${CHANGE} ${subject.checkpoint} --from <file>` });
    },
    briefAnswerIs(answer: string): void {
      const refused = /^refused: (.*)$/.exec(answer)?.[1];

      if (refused) expect(outcome).toEqual({ refused });
      else if (answer === "the families of that checkpoint and their counts")
        expect(outcome).toEqual({ families: [{ family: "spec-gap", open: 3, parts: [1] }, { family: "interleaving", open: 16, parts: [1] }, { family: "input-boundary", open: 0, parts: [] }] });
      else if (answer.startsWith("that finding whole")) {
        const others = { "that finding whole, with the other of its file": ["interleaving-2"], "that finding whole, with no other": [] }[answer];
        expect(others).toBeDefined();
        const { findings: [found], others: listed, answers } = outcome as FindingsBriefParams;
        expect(found).toMatchObject({ verdict: "not judged", expected: { path: "plan.md", quote: "an invoice is paid once" }, observed: "it is paid twice" });
        expect(listed.map(({ finding }) => finding)).toEqual(others);
        expect(answers).toContain(`checkpoint answer ${CHANGE} `);
      } else {
        expect(answer).toBe("the cells of spec-gap alone, with its text");
        expect([...new Set(briefed().cells.map(({ family }) => family))]).toEqual(["spec-gap"]);
        expect(briefed().text).toBe("How to look for spec-gap");
      }
    },
    async briefSaysParts(parts: string): Promise<void> {
      expect(briefed().parts).toBe(Number(parts));
      const last = await useCase.execute(CHANGE, subject.checkpoint, { family: subject.family, part: Number(parts) });
      expect(last).toMatchObject({ part: Number(parts) });
      expect(await useCase.execute(CHANGE, subject.checkpoint, { family: subject.family, part: Number(parts) + 1 })).toHaveProperty("refused");
      expect(briefed().cells.length).toBeLessThanOrEqual(60);
    },
    briefHoldsOpenCells(open: string): void {
      expect(briefed().cells).toHaveLength(Number(open));
    },
    briefListsFound(found: string): void {
      expect(briefed().found).toHaveLength(Number(found));
    },
  };
}
