// Synced by feat2test. Matching step implementations are preserved.

import { expect } from "vitest";
import { DropStageUseCase } from "../../application/use-cases/drop-stage.use-case.ts";
import type { DroppingParams } from "../../domain/schemas/stage-checkout.schema.ts";
import { FIVE, checkoutOf, planText } from "./planned-change.fixture.ts";
import { InMemoryStageCheckoutRepository, type Held } from "./repositories/in-memory-stage-checkout.repository.ts";

const CHANGE = "add-orders";
const TASK = "app-domain: write `Order`";
const QUESTION = { source: "the implement phase", names: TASK, findings: ["who may cancel an order?"] };
const ZONE = "infrastructure of billing is failed";

export function createSteps() {
  const repository = new InMemoryStageCheckoutRepository();
  const drop = new DropStageUseCase(repository);
  const held: Record<number, Held> = {};
  let answer: DroppingParams;

  return {
    // Context
    twoCheckoutsOpen(): void {
      repository.plan = planText(FIVE.map((workstream) => ({ workstream })));
      for (const phase of [1, 2]) held[phase] = repository.hold(checkoutOf(CHANGE, phase, FIVE[phase - 1]));
    },
    checkoutsHold(one: string, two: string): void {
      const holds: Record<string, (checkout: Held) => unknown> = {
        "two files unfinished": ({ uncommitted }) => uncommitted.push("order.entity.ts", "order.entity.test.ts"),
        "one commit of its own": ({ commits }) => commits.push({ id: "c1", files: ["order-store.ts"] }),
        nothing: () => undefined,
      };

      for (const [index, what] of [one, two].entries()) {
        expect(Object.keys(holds)).toContain(what);
        holds[what]!(held[index + 1]!);
      }
    },
    phaseTwoIs(state: string): void {
      if (state === "left with one task unticked") {
        held[2]!.pending.push(TASK);

        return;
      }

      if (state === "left with a question of its builder") {
        held[2]!.pending.push(TASK);
        held[2]!.raised.push(QUESTION);

        return;
      }

      expect(state).toBe("closed, with a zone that fails");
      held[2]!.commits.push({ id: "c102", closes: 2 });
      held[2]!.lacking.push(ZONE);
    },

    // Action
    async dropAsked(asked: string): Promise<void> {
      const phase = /^phase (\d)$/.exec(asked)?.[1];
      if (!phase) expect(asked).toBe("the change");
      answer = await drop.execute(CHANGE, { phase: phase ? Number(phase) : undefined });
    },
    async dropWithRaise(raise: string): Promise<void> {
      const phase = /^--raise (\d)$/.exec(raise)?.[1];
      if (!phase) expect(raise).toBe("nothing");
      answer = await drop.execute(CHANGE, { raise: phase ? Number(phase) : undefined });
    },

    // Outcome
    branchesKept(kept: string): void {
      const branches = kept === "none" ? [] : kept.split(", ");
      expect(answer.putAway.filter((put) => put.kept).map(({ branch }) => branch)).toEqual(branches);
      expect(answer.putAway.filter(({ branch }) => repository.branches.has(branch)).map(({ branch }) => branch)).toEqual(branches);
    },
    noCheckoutLeftOf(gone: string): void {
      const phases = [...gone.matchAll(/\d/g)].map(([phase]) => Number(phase));
      expect(answer.putAway.map(({ phase }) => phase)).toEqual(phases);
      expect(repository.open.map(({ phase }) => phase)).toEqual([1, 2].filter((phase) => !phases.includes(phase)));
      expect(repository.released).toEqual(phases);
    },
    feedbackIs(feedback: string): void {
      expect(repository.taken).toEqual(feedback.endsWith("that question") ? [QUESTION] : []);

      if (feedback === "none" || feedback === "that question") {
        expect([repository.raised, answer.raised]).toEqual([[], undefined]);

        return;
      }

      const [, phase, named] = /^raised on phase (\d), naming the (task|zone)(?:, after that question)?$/.exec(feedback)!;
      expect(repository.raised).toEqual([{ phase: Number(phase), says: expect.stringContaining(named === "task" ? TASK : ZONE) }]);
    },
  };
}
