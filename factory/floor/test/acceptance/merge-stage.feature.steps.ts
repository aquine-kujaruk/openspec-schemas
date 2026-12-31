// Synced by feat2test. Matching step implementations are preserved.

import { expect } from "vitest";
import { MergeStageUseCase } from "../../application/use-cases/merge-stage.use-case.ts";
import type { MergingParams } from "../../domain/schemas/stage-checkout.schema.ts";
import { FIVE, checkoutOf, planText } from "./planned-change.fixture.ts";
import { InMemoryStageCheckoutRepository, type Commit, type Held } from "./repositories/in-memory-stage-checkout.repository.ts";

const CHANGE = "add-orders";
const BASE = "root";

export function createSteps() {
  const repository = new InMemoryStageCheckoutRepository();
  const merge = new MergeStageUseCase(repository);
  let building: Held;
  let merged = 1;
  let merging: MergingParams;
  let before: Commit[] = [];
  let planBefore = "";
  let earlier: Promise<MergingParams> | undefined;

  const closing = (phase: number): Commit => ({ id: `c10${phase}`, closes: phase, files: [`part-${phase}.ts`], trailers: [`Factory-Stage: ${CHANGE} ${phase}`] });
  const phases = (...done: number[]) => FIVE.map((workstream, index) => ({ workstream, done: done.includes(index + 1) }));
  const phaseIn = (plan: string, phase: number) => new RegExp(`### Phase ${phase}:[^]*?(?=\\n### Phase |$)`).exec(plan)![0];

  const holdCheckout = (phase: number, given: Partial<Held> = {}): Held => {
    repository.plan = planText(phases());
    repository.history = [{ id: BASE }];
    merged = phase;

    return repository.hold(checkoutOf(CHANGE, phase, phase ? FIVE[phase - 1] : undefined), given);
  };

  const run = async () => {
    before = [...repository.history];
    planBefore = repository.plan;
    merging = await merge.execute(CHANGE, merged);
    if (earlier) expect((await earlier).state).toBe("merged");
  };

  return {
    // Context
    checkoutOpenForPhase(phase: string): void {
      building = holdCheckout(Number(phase));
    },
    phaseIs(state: string): void {
      const states: Record<string, () => unknown> = {
        "closed and certified": () => building.commits.push(closing(merged)),
        "the seams, written": () => building.uncommitted.push("signatures.ts"),
        "left with one task unticked": () => building.pending.push("verify the phase"),
        "fully ticked, with no closing commit": () => undefined,
        "closed, with a zone that went stale since": () => {
          building.commits.push(closing(merged));
          building.lacking.push("app-domain of billing is stale (files)");
        },
        "closed, by a commit that was amended since": () => {
          building.commits.push(closing(merged));
          building.lacking.push("app-domain of billing is missing");
        },
        "closed and certified, with a file uncommitted": () => {
          building.commits.push(closing(merged));
          building.uncommitted.push("notes.md");
        },
        "left unticked, with a question of its builder": () => {
          building.pending.push("verify the phase");
          building.raised.push({ source: "the implement phase", names: "app-domain", findings: ["who may cancel an order?"] });
        },
      };

      expect(Object.keys(states)).toContain(state);
      states[state]!();
    },
    phaseTwoClosedAndCertified(): void {
      building = holdCheckout(2, { commits: [closing(2)] });
    },
    mergeSituation(situation: string): void {
      const situations: Record<string, () => unknown> = {
        "no other phase was merged since it was opened": () => undefined,
        "phase 1 was merged since, in other files": () => repository.history.push(closing(1)),
        "phase 1 was merged since and changed a file it changed": () => repository.history.push({ ...closing(1), files: ["part-2.ts"] }),
        "the merge of phase 1 is still running": () => {
          repository.hold(checkoutOf(CHANGE, 1, "app-domain"), { commits: [closing(1)] });
          earlier = merge.execute(CHANGE, 1);
        },
      };

      expect(Object.keys(situations)).toContain(situation);
      situations[situation]!();
    },
    changesLiveIn(place: string): void {
      expect(["GitHub", "the folder"]).toContain(place);
    },
    phaseTwoClosedBesideOne(): void {
      building = holdCheckout(2, { commits: [closing(2)], text: phaseIn(planText(phases(2)), 2) });
      // Phase 1 has ticked tasks of its own in a checkout nobody merges yet.
      repository.hold(checkoutOf(CHANGE, 1, "app-domain"), { text: phaseIn(planText(phases(1)), 1) });
    },

    // Action
    async phaseMerged(phase: string): Promise<void> {
      expect(Number(phase)).toBe(merged);
      await run();
    },
    async phaseTwoMerged(): Promise<void> {
      await run();
    },

    // Outcome
    mergingAnswers(answer: string): void {
      expect(merging.state, JSON.stringify(merging)).toBe(answer);
      if (merging.state !== "merged") expect(merging.findings).not.toEqual([]);
    },
    checkoutLeft(checkout: string): void {
      const { branch } = checkoutOf(CHANGE, merged);
      expect(["removed", "as it was"]).toContain(checkout);
      expect([repository.open.length, repository.branches.has(branch)]).toEqual(checkout === "removed" ? [0, false] : [1, true]);
    },
    changeBranchHolds(held: string, holds: string): void {
      const { history } = repository;
      const [mergeCommit] = history.filter(({ parents }) => parents);
      const closed = history.find(({ closes }) => closes === merged);

      const answers: Record<string, () => boolean> = {
        "the closing commit of phase 1, as its checkout wrote it": () => JSON.stringify(closed) === JSON.stringify(closing(1)),
        "a merge commit whose second parent is that closing commit": () => mergeCommit?.parents?.[1] === closed?.id,
        "a commit of the merge that names a trailer of the factory": () => mergeCommit?.trailers !== undefined,
        "phase 1 certified, with nothing run again": () => closed !== undefined && !repository.stale.has(1),
        "a closing commit of phase 0 that attests no zone": () => closed?.trailers?.length === 1,
      };

      expect(Object.keys(answers)).toContain(held);
      expect(answers[held]!() ? "yes" : "no").toBe(holds);
    },
    changeBranchIs(change: string): void {
      const added = repository.history.slice(before.length).map(({ id }) => id);
      const own = ["c102", "m2"];
      const expected: Record<string, string[]> = { "ahead by its commits": own, "as it was": [], "ahead by both": ["c101", "m1", ...own] };

      expect(Object.keys(expected)).toContain(change);
      expect(added).toEqual(expected[change]);
    },
    planShowsPhaseTwo(shown: string): void {
      expect(shown).toBe("with its ticks");
      expect(phaseIn(repository.plan, 2)).not.toContain("- [ ]");
    },
    planShowsPhaseOne(other: string): void {
      expect(other).toBe("as it was");
      expect(phaseIn(repository.plan, 1)).toBe(phaseIn(planBefore, 1));
    },
  };
}
