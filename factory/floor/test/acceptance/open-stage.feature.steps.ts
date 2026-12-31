// Synced by feat2test. Matching step implementations are preserved.

import { expect } from "vitest";
import { modelFor, orderedModels } from "../../../shared/domain/schemas/configuration.schema.ts";
import { OpenStageUseCase } from "../../application/use-cases/open-stage.use-case.ts";
import type { OpeningParams, StageCheckoutParams } from "../../domain/schemas/stage-checkout.schema.ts";
import { FIVE, checkoutOf, headingLink, planText, topologyOf, type PlannedPhase } from "./planned-change.fixture.ts";
import { InMemoryStageCheckoutRepository } from "./repositories/in-memory-stage-checkout.repository.ts";

const CHANGE = "add-orders";
const ENVIRONMENT = "MADE_UP=of-the-original\n";
const EVERY_ANSWER = ["opened", "not certified", "built", "refused"];

export function createSteps() {
  const repository = new InMemoryStageCheckoutRepository();
  const open = new OpenStageUseCase(repository);
  let phases: PlannedPhase[] = FIVE.map((workstream) => ({ workstream }));
  let limit: number | undefined;
  let projectModels: Record<string, string> = {};
  let opening: OpeningParams;

  const plan = () => repository.plan = planText(phases);

  /** The second and the third phase link the first one, whose signatures they share. */
  const readEachOther = () => {
    for (const reader of [1, 2]) phases[reader] = { ...phases[reader], text: `It follows ${headingLink(1)}.` };
    plan();
  };

  const ask = async (phase?: number, order?: string) => {
    opening = await open.execute(CHANGE, phase, { atOnce: limit, session: "s-1", ordered: orderedModels(order) });
  };

  const openedNow = (): StageCheckoutParams[] => {
    expect(opening.state, JSON.stringify(opening)).toBe("opened");

    return opening.state === "opened" ? opening.open : [];
  };

  const refusal = (): string => {
    expect(opening.state).toBe("refused");

    return opening.state === "refused" ? opening.findings.join("\n") : "";
  };

  /** A project of two products whose change crosses both, five phases of the server and one of the web. */
  const crossProducts = () => {
    repository.where.declared = true;
    repository.topology = topologyOf(["api", "web"]);
    repository.builders = ["factory-phase", "factory-seams", ...["api", "web"].flatMap((product) => FIVE.map((workstream) => `factory-${product}-${workstream}`))];
    phases = [...FIVE.map((workstream) => ({ workstream: `api/${workstream}` })), { workstream: "web/app-domain" }];
    plan();
  };

  return {
    // Context
    readyChangeOfFivePhases(): void {
      readEachOther();
      repository.close(0);
    },
    phasesMerged(merged: string): void {
      const numbers = merged === "none" ? [] : merged.split(", ").map(Number);
      for (const number of numbers) phases[number - 1] = { ...phases[number - 1], done: true };
      plan();
      repository.close(...numbers);
    },
    attestedState(state: string): void {
      const stale = /^a zone of phase (\d) is stale since its commit$/.exec(state)?.[1];

      if (stale) repository.stale.set(Number(stale), ["infrastructure of billing is stale (files)"]);
      else expect(["no commit attests anything", "every merged phase is certified"]).toContain(state);
    },
    projectSetsAtOnce(atOnce: string): void {
      limit = atOnce === "nothing" ? undefined : Number(atOnce);
    },
    changeWhosePhasesRead(reads: string): void {
      expect(["two sections", "nothing"]).toContain(reads);

      if (reads === "nothing") plan();
      else readEachOther();
    },
    seamsAre(seams: string): void {
      expect(["merged", "not merged"]).toContain(seams);
      if (seams === "merged") repository.close(0);
    },
    projectWithProducts(products: string): void {
      expect(["no product declared", "the products api web"]).toContain(products);
      if (products === "the products api web") crossProducts();
    },
    changeWhosePhaseBuilds(phase: string, workstream: string): void {
      if (workstream === "the seams") {
        readEachOther();

        return;
      }

      const index = Number(phase) - 1;

      if (workstream === "no workstream") phases[index] = {};
      else expect(phases[index]!.workstream).toBe(workstream);
      // What the phase waits for is merged before it opens.

      if (index === 4) this.phasesMerged("1, 2, 3, 4");
      plan();
    },
    originalCheckoutHas(original: string): void {
      expect(["a .env", "no .env"]).toContain(original);
      if (original === "a .env") repository.environment = ENVIRONMENT;
    },
    changeWhosePhaseOneBuilds(): void {
      expect(phases[0]!.workstream).toBe("app-domain");
      plan();
    },
    readyChangeSeamsMerged(): void {
      readEachOther();
      repository.close(0);
    },
    phaseTwoBefore(before: string): void {
      const checkout = checkoutOf(CHANGE, 2, "infrastructure");

      const states: Record<string, () => unknown> = {
        "has no checkout": () => undefined,
        "has a checkout with a task ticked": () => repository.hold(checkout, { pending: ["verify the phase"] }),
        "was put away on its branch": () => repository.branches.set(checkout.branch, [{ id: "w2", files: ["part-2.ts"] }]),
        "fails to install its packages": () => repository.failing.set(2, "pnpm install failed"),
      };

      expect(Object.keys(states)).toContain(before);
      states[before]!();
    },
    phaseTwoIs(state: string): void {
      if (state === "ready to start") return;
      this.phasesMerged("2");

      if (state === "closed, with a zone that fails") repository.stale.set(2, ["infrastructure of billing is failed"]);
      else expect(state).toBe("closed and certified");
    },
    checkoutHoldsChange(): void {
      plan();
    },
    changeHasFault(fault: string): void {
      const faults: Record<string, () => unknown> = {
        "validation reports it not approved": () => repository.faults = ["the plan is not approved"],
        "the builder factory-app-domain is not installed": () => repository.builders = repository.builders.filter((name) => name !== "factory-app-domain"),
        "src/orders/order.entity.ts is not committed": () => repository.faults = ["src/orders/order.entity.ts is not committed"],
        "nothing else": () => undefined,
      };

      expect(Object.keys(faults)).toContain(fault);
      faults[fault]!();
    },
    projectModelsAndBuilders(configured: string): void {
      projectModels = configured === "nothing" ? {} : Object.fromEntries(configured.split(", ").map((entry) => entry.split(": ") as [string, string]));
    },
    changeWhosePhaseOneBuildsApiCore(): void {
      crossProducts();
    },

    // Action
    async changeOpened(): Promise<void> {
      await ask();
    },
    async phaseOpened(phase: string): Promise<void> {
      await ask(Number(phase));
    },
    async phaseOneOpened(): Promise<void> {
      await ask(1);
    },
    async phaseTwoOpenedAlone(): Promise<void> {
      await ask(2);
    },
    async namedChangeOpened(change: string): Promise<void> {
      opening = await open.execute(change, undefined, {});
    },
    async phaseOneOpenedWithOrder(order: string): Promise<void> {
      await ask(1, order === "nothing" ? undefined : order);
    },

    // Outcome
    openingAnswers(answer: string): void {
      expect(EVERY_ANSWER).toContain(answer);
      expect(opening.state).toBe(answer);
    },
    phasesOpened(opened: string): void {
      const made = repository.made.map(({ phase }) => phase).join(", ");
      expect(made || "none").toBe(opened);
    },
    checkoutPlace(place: string, branch: string): void {
      expect(openedNow()).toEqual([expect.objectContaining({ checkout: place, branch })]);
    },
    checkoutBuilder(builder: string): void {
      expect(openedNow()[0]!.agentType).toBe(builder);
    },
    phaseStartedThere(): void {
      expect(repository.heldBy(openedNow()[0]!).started).toBe(true);
    },
    checkoutHolds(held: string): void {
      expect(repository.heldBy(openedNow()[0]!).environment).toBe(held === "no .env" ? undefined : ENVIRONMENT);
    },
    phaseTwoAfter(after: string): void {
      const checkout = checkoutOf(CHANGE, 2, "infrastructure");
      const made = repository.made.filter(({ phase }) => phase === 2);
      const [held] = repository.open.filter(({ phase }) => phase === 2);

      const states: Record<string, () => void> = {
        "has a new checkout, started": () => expect([made.length, repository.heldBy(held!).started]).toEqual([1, true]),
        "has the same checkout, with nothing made": () => expect([made, openedNow().filter(({ phase }) => phase === 2)]).toEqual([[], [checkout]]),
        "has a new checkout on that branch": () => expect([made.length, repository.heldBy(held!).commits.map(({ id }) => id)]).toEqual([1, ["w2"]]),
        "has no checkout, and the opening names the step": () => {
          expect(held).toBeUndefined();
          expect(refusal()).toContain("pnpm install failed");
        },
      };

      expect(Object.keys(states)).toContain(after);
      states[after]!();
    },
    openingGives(outcome: string): void {
      if (outcome.startsWith("refused: ")) expect(refusal()).toBe(outcome.replace("refused: ", ""));
      else expect(openedNow().map(({ phase, repair }) => [phase, repair])).toEqual([[2, outcome === "opened as a repair"]]);
    },
    refusedNaming(named: string): void {
      const said = refusal();
      for (const part of named.split(" and ")) expect(said).toContain(part);
    },
    noCheckoutMade(): void {
      expect(repository.made).toEqual([]);
    },
    checkoutAnswersModel(answered: string): void {
      expect(openedNow()[0]!.model ?? "none").toBe(answered);
    },
    builderRunsOn(runs: string): void {
      // The file of the builder names what the project configures, and the call that starts it passes what the order names.
      const model = openedNow()[0]!.model ?? modelFor(projectModels, { product: "api", kind: "app-domain" });
      expect(model ?? "the model of the session").toBe(runs);
    },
    orderedOpeningIs(outcome: string): void {
      if (outcome.startsWith("refused, naming the key ")) expect(refusal()).toContain(outcome.replace("refused, naming the key ", ""));
      else expect(openedNow()[0]!.model).toBe(outcome === "opened" ? "sonnet" : undefined);
    },
  };
}
