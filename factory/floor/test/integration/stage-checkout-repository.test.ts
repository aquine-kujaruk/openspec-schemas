import { describe, expect, it } from "vitest";
import type { OpenedCheckoutResponse } from "../../../shared/infrastructure/adapter-interfaces/worktree.adapter-interface.ts";
import type { StageCheckoutParams } from "../../domain/schemas/stage-checkout.schema.ts";
import { StageCheckoutRepositoryImplementation } from "../../infrastructure/repository-implementations/stage-checkout.repository-implementation.ts";
import { FIVE, checkoutOf, planText } from "../acceptance/planned-change.fixture.ts";
import { InMemoryStageCheckoutAdapter } from "./adapters/in-memory-stage-checkout.adapter.ts";

const CHANGE = "add-orders";
const opened = (phase: number): StageCheckoutParams => checkoutOf(CHANGE, phase, phase ? FIVE[phase - 1] : undefined);
const recorded = (phase: number): OpenedCheckoutResponse => ({ ...opened(phase), change: CHANGE });
const worktreeOf = ({ checkout, branch }: StageCheckoutParams) => ({ path: checkout, branch });
const zone = (state: string, commit?: string) => ({ subject: { name: "infrastructure", module: "billing" }, state, moved: [], ...(commit ? { commit } : {}) });

const over = (given: ConstructorParameters<typeof InMemoryStageCheckoutAdapter>[0]) => {
  const project = new InMemoryStageCheckoutAdapter(given);

  return { project, repository: new StageCheckoutRepositoryImplementation(project) };
};

describe("the checkouts of a change of five phases", () => {
  it("are the ones the record names whose worktree exists", async () => {
    const { repository } = over({ record: [0, 1, 2].map(recorded), worktrees: [opened(0), opened(2)].map(worktreeOf) });

    expect(await repository.listOpened(CHANGE)).toEqual([opened(0), opened(2)]);
    expect(await repository.listOpened("add-refunds")).toEqual([]);
  });

  it("are made, prepared and recorded, each with the session that asked", async () => {
    const { project, repository } = over({});
    const { checkout, branch } = opened(1);

    expect(await repository.makeCheckout(CHANGE, { ...opened(1), repair: true })).toEqual({ success: true, output: "" });
    expect(project.calls).toEqual([`add ${checkout} ${branch}`, `prepare ${checkout} for add-orders 1 to repair it`, `keep ${checkout}`]);
    expect(project.record).toEqual([{ ...recorded(1), repair: true }]);
    expect(await repository.listOpened(CHANGE)).toEqual([{ ...opened(1), repair: true }]);
  });

  it("are not recorded when their preparation fails", async () => {
    const { project, repository } = over({ fails: "pnpm install failed" });

    expect(await repository.makeCheckout(CHANGE, opened(1))).toEqual({ success: false, output: "pnpm install failed" });
    expect(project.record).toEqual([]);
  });

  it("are merged, put away and removed by their branch", async () => {
    const { checkout, branch } = opened(1);
    const asked = { source: "the implement phase", names: "app-domain", findings: ["who may cancel an order?"] };
    const { project, repository } = over({ uncommitted: { [checkout]: ["order.entity.ts"] }, raised: { [checkout]: [asked] } });

    expect(await repository.uncommittedOf(opened(1))).toEqual(["order.entity.ts"]);
    expect(await repository.raisedIn(CHANGE, opened(1))).toEqual([asked]);
    await repository.takeFeedback(CHANGE, opened(1));
    expect(await repository.putAway(CHANGE, opened(1))).toEqual({ kept: true });
    expect(await repository.mergeCheckout(opened(1))).toEqual({ commit: "m1" });
    await repository.bringText(CHANGE, opened(1));
    await repository.removeCheckout(CHANGE, opened(1), { keepBranch: true });
    await repository.releasePhase(CHANGE, 1);
    await repository.raiseFeedback(CHANGE, 1, "it could not be closed");
    expect(await repository.closeSeams(CHANGE, opened(0))).toEqual({ commit: "c0" });

    expect(project.calls).toEqual([
      `take the feedback of ${checkout}`, `put away ${checkout}: chore(add-orders): put away unfinished, Phase 1: Part 1`, `merge ${branch}: Merge ${branch}: Phase 1: Part 1`,
      `bring phase 1 from ${checkout}`, `remove ${checkout} keeping ${branch}`, "release 1", "raise on 1: it could not be closed", `close the seams in ${opened(0).checkout}`,
    ]);
  });
});

describe("what a change answers before it is opened", () => {
  it("is what validation finds, and what is not committed only once it finds nothing", async () => {
    const uncommitted = { ".": ["src/orders/order.entity.ts"] };

    expect(await over({ uncommitted, findings: ["[approved] the plan is not approved"] }).repository.faultsOf(CHANGE)).toEqual(["[approved] the plan is not approved"]);
    expect(await over({ uncommitted }).repository.faultsOf(CHANGE)).toEqual(["src/orders/order.entity.ts is not committed"]);
    expect(await over({}).repository.faultsOf(CHANGE)).toEqual([]);
  });

  it("is its place, its route, the builders it holds and what an order may name", async () => {
    const route = { change: CHANGE, phases: [], mayStart: [1], marks: "none" as const };
    const { repository } = over({ route });

    expect(await repository.getPlace()).toEqual({ home: "/home/ana", repository: "shop", declared: false });
    expect(await repository.routeOf(CHANGE)).toBe(route);
    expect(await repository.installedBuilders()).toEqual(["factory-app-domain", "factory-seams"]);
    expect(await repository.listOrderable()).toEqual(["seams", "phase", "step", "app-domain", "infrastructure"]);
  });
});

describe("how a phase stands", () => {
  const certifications = {
    ".": { phases: [{ number: 0, closed: true, certified: true, zones: [] }, { number: 2, closed: false, certified: false, zones: [] }] },
    [opened(2).checkout]: { phases: [{ number: 2, closed: true, certified: false, zones: [zone("stale", "a1"), zone("current")] }] },
  };

  it("is read in the checkout of the change and in its own", async () => {
    const { repository } = over({ certifications });

    expect(await repository.standingOf(CHANGE)).toEqual([
      { number: 0, closed: true, certified: true, lacking: [] }, { number: 2, closed: false, certified: false, lacking: ["it has no closing commit"] },
    ]);

    expect(await repository.standingIn(CHANGE, opened(2))).toEqual({
      number: 2, closed: true, certified: false, lacking: ["infrastructure of billing is stale", "infrastructure of billing is attested by no commit"],
    });
  });

  it("is told by the tasks its own plan leaves pending", async () => {
    const { repository } = over({ plan: planText(FIVE.map((workstream, index) => ({ workstream, done: index === 0 }))) });

    expect(await repository.pendingOf(CHANGE, opened(1))).toEqual([]);
    expect(await repository.pendingOf(CHANGE, opened(2))).not.toEqual([]);
  });
});
