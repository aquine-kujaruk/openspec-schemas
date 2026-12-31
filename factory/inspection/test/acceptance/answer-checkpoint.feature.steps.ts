// Synced by feat2test. Matching step implementations are preserved.

import { expect } from "vitest";
import { AnswerCheckpointUseCase } from "../../application/use-cases/answer-checkpoint.use-case.ts";
import { BriefCheckpointUseCase } from "../../application/use-cases/brief-checkpoint.use-case.ts";
import { InspectWorkOrderUseCase } from "../../application/use-cases/inspect-work-order.use-case.ts";
import type { CheckpointDefectParams, VerdictParams } from "../../domain/schemas/checkpoint.schema.ts";
import { answeredIn, cellsOver, foundIn } from "../unit/domain/checkpoints.fixture.ts";
import { HANDED, JUDGED, PAY_INVOICE } from "../unit/domain/handed-in.fixture.ts";
import { InMemoryCheckpointRepository } from "./repositories/in-memory-checkpoint.repository.ts";
import { InMemoryFinalInspectionRepository } from "./repositories/in-memory-final-inspection.repository.ts";

const CHANGE = "add-orders";
const CODE = "code-follows-plan";
const FAMILY = "interleaving";

export function createSteps() {
  const records = new InMemoryFinalInspectionRepository();
  const checkpoints = new InMemoryCheckpointRepository();
  const useCase = new AnswerCheckpointUseCase(checkpoints);
  const cells = cellsOver(FAMILY, [PAY_INVOICE], 3);
  let outcome: Awaited<ReturnType<AnswerCheckpointUseCase["execute"]>>;
  let verdict: VerdictParams;

  const findings = () => checkpoints.kept.get(CODE)!.findings;

  return {
    // Context
    checkpointWithThreeCells(): void {
      checkpoints.hold("certificates");
      checkpoints.seed({ cells: { [CODE]: cells }, lines: { [PAY_INVOICE]: 40 } });
    },
    checkpointThatWaits(): void {
      checkpoints.seed({ cells: { [CODE]: cells }, lines: { [PAY_INVOICE]: 40 } });
    },
    checkpointWithOneFinding(): void {
      const refuted = foundIn(cells[1]!, { finding: `${FAMILY}-2`, verdict: "refuted", reason: "not reproduced", proof: "it was paid twice and kept once" });
      checkpoints.hold("certificates");
      checkpoints.seed({ cells: { [CODE]: cells } });
      checkpoints.kept.set(CODE, answeredIn(CHANGE, CODE, cells, { findings: [foundIn(cells[0]!), refuted] }));
    },
    checkpointAllRefuted(): void {
      checkpoints.hold("certificates", "tasks", "scenarios", "tests-prove-plan", "walk", "audit");
      checkpoints.seed({ cells: { [CODE]: cells } });
    },
    passesRaised(raised: string): void {
      const passes = raised.split(", ").map(Number);
      const answered = answeredIn(CHANGE, CODE, cells);

      const refuted = passes.flatMap((count, index) => Array.from({ length: count }, (): Partial<CheckpointDefectParams> => ({ pass: index + 1 })))
        .map((given, index) => foundIn(cells[0]!, { ...given, finding: `${FAMILY}-${index + 1}`, verdict: "refuted", reason: "not reproduced", proof: "it was tried" }));

      checkpoints.kept.set(CODE, { ...answered, passes: { [FAMILY]: passes }, cells: answered.cells.map((cell) => ({ ...cell, pass: passes.length })), findings: refuted });
    },

    // Action
    async inspectorHandsIn(handed: string): Promise<void> {
      expect(Object.keys(HANDED)).toContain(handed);
      outcome = await useCase.execute(CHANGE, CODE, HANDED[handed]!(cells.map(({ cell }) => cell)));
    },
    async inspectorHandsInVerdict(verdict: string, given: string): Promise<void> {
      expect(["stands", "refuted"]).toContain(verdict);
      expect(Object.keys(JUDGED)).toContain(given);
      outcome = await useCase.execute(CHANGE, CODE, { verdicts: [{ finding: `${FAMILY}-1`, verdict: verdict as "stands" | "refuted", ...JUDGED[given] }] });
    },
    async verifyChange(): Promise<void> {
      records.seed({ inspection: { name: CHANGE, repository: false, drawings: [], workstreams: [], procedures: [] } });
      verdict = await new InspectWorkOrderUseCase(records, checkpoints).execute(CHANGE, { checkOnly: false, proved: [] }) as VerdictParams;
    },

    // Outcome
    handingIs(taken: string): void {
      const refused = /^refused: (.*)$/.exec(taken)?.[1];
      expect(outcome.refused.map((line) => line.split(": ").at(-1)))).toEqual(refused ? [refused] : []);
      expect(outcome.taken > 0).toBe(!refused);
    },
    cellsStayOpen(open: string): void {
      expect(outcome.open).toBe(Number(open));
    },
    findingCountsAs(counts: string): void {
      expect(findings()[0]!.verdict).toBe({ standing: "stands", refuted: "refuted", "not judged": "not judged" }[counts]);
    },
    async familyIs(done: string): Promise<void> {
      const reading = verdict.checkpoints.find(({ name }) => name === CODE)!;
      const brief = await new BriefCheckpointUseCase(checkpoints).execute(CHANGE, CODE, { family: FAMILY });
      // One that never ran dry closed its round as failed, so the next round asks it whole.
      expect(brief).toMatchObject({ cells: { length: done === "done" ? 0 : 3 }, round: done === "never dry" ? 2 : 1 });
      expect(reading.note ?? "").toEqual(done === "never dry" ? expect.stringContaining(`the family ${FAMILY} never ran dry`) : "");
    },
    checkpointReportedAs(state: string): void {
      expect(verdict.checkpoints.find(({ name }) => name === CODE)?.state).toBe(state);
    },
  };
}
