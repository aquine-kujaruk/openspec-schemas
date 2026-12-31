import { describe, expect, it } from "vitest";
import type { RouteStageParams } from "../../../../../shared/domain/schemas/route.schema.ts";
import { BuildRoundAggregate } from "../../../../domain/aggregates/build-round.aggregate.ts";
import type { StageCheckoutParams } from "../../../../domain/schemas/stage-checkout.schema.ts";

type Phase = { waitsFor?: number[]; state?: RouteStageParams["state"]; certified?: boolean; reads?: boolean };

const checkoutOf = (phase: number): StageCheckoutParams => ({
  phase, title: `Phase ${phase}`, agentType: "factory-phase", checkout: `/checkouts/${phase}`, branch: `orders--${phase}`, repair: false,
});

/** A round over some phases, in the order of the plan. */
const roundOf = (phases: Phase[], { open = [], atOnce, seams = false }: { open?: number[]; atOnce?: number; seams?: boolean } = {}) => new BuildRoundAggregate({
  route: {
    change: "orders", marks: "none", mayStart: [],
    phases: phases.map(({ waitsFor = [], state = "ready", reads = false }, index) => ({
      number: index + 1, title: `Phase ${index + 1}`, state, aggregator: waitsFor.length > 0, waitsFor,
      reads: reads ? [{ phase: 1, heading: "The call" }] : [], tasks: { done: state === "closed" ? 1 : 0, pending: state === "closed" ? 0 : 1 },
    })),
  },
  standing: [
    { number: 0, closed: seams, certified: seams, lacking: [] },
    ...phases.map(({ state, certified = state === "closed" }, index) => ({ number: index + 1, closed: state === "closed", certified, lacking: certified ? [] : ["app-domain is stale"] })),
  ],
  open: open.map(checkoutOf), atOnce,
});

const opens = (round: BuildRoundAggregate) => round.toOpen().map(({ phase }) => phase);
const CLOSED = { state: "closed" as const };

describe("what a round opens", () => {
  it("is the seams alone while nothing is built and the phases read each other", () => {
    expect(opens(roundOf([{}, { reads: true }]))).toEqual([0]);
    expect(opens(roundOf([{}, { reads: true }], { open: [0] }))).toEqual([]);
    expect(opens(roundOf([{}, { reads: true }], { seams: true }))).toEqual([1, 2]);
  });

  it("is no seams for a change that was begun without them", () => {
    expect(opens(roundOf([CLOSED, { reads: true }]))).toEqual([2]);
  });

  it("is each phase that may start and has no checkout, up to the number at once", () => {
    expect(opens(roundOf([{}, {}, {}, {}]))).toEqual([1, 2, 3]);
    expect(opens(roundOf([{}, {}, {}, {}], { open: [1] }))).toEqual([2, 3]);
    expect(opens(roundOf([{}, {}], { atOnce: 1 }))).toEqual([1]);
    expect(opens(roundOf([{}, {}, {}, {}, {}, {}, {}, {}], { atOnce: 9 }))).toHaveLength(6);
  });

  it("is no phase that another checkout builds", () => {
    expect(opens(roundOf([{ state: "building" }, {}]))).toEqual([2]);
  });

  it("is an aggregator only once the aggregators it waits for are certified", () => {
    const phases = (certified: boolean): Phase[] => [CLOSED, { ...CLOSED, waitsFor: [1], certified }, { waitsFor: [1, 2] }];

    expect(opens(roundOf(phases(false)))).toEqual([]);
    expect(opens(roundOf(phases(true)))).toEqual([3]);
  });
});

describe("what a round answers", () => {
  it("is what is open and what waits", () => {
    expect(roundOf([{}, { state: "waiting", waitsFor: [1] }]).answer([checkoutOf(1)])).toEqual({ state: "opened", change: "orders", open: [checkoutOf(1)], waiting: [2] });
  });

  it("is each closed phase that is not certified when nothing else opens", () => {
    expect(roundOf([{ ...CLOSED, certified: false }, { waitsFor: [1] }]).answer([])).toEqual({ state: "not certified", change: "orders", lacking: [{ phase: 1, zones: ["app-domain is stale"] }] });
  });

  it("is that the change is built once every phase is closed and certified", () => {
    expect(roundOf([CLOSED, CLOSED]).answer([])).toEqual({ state: "built", change: "orders" });
  });
});

describe("what opening one phase alone comes to", () => {
  it.each([
    { asked: 0, phases: [{}], comes: { refused: "the change has no seams: its phases read nothing of each other" } },
    { asked: 7, phases: [{}], comes: { refused: "the plan has no phase 7" } },
    { asked: 1, phases: [{}, { reads: true }], comes: { refused: "phase 1 waits for the seams, phase 0" } },
    { asked: 1, phases: [{ state: "building" as const }], comes: { refused: "another checkout builds phase 1" } },
    { asked: 2, phases: [{ ...CLOSED, certified: false }, { waitsFor: [1] }], comes: { refused: "phase 2 waits for phase 1" } },
    { asked: 1, phases: [{ ...CLOSED, certified: false }], comes: [{ phase: 1, repair: true }] },
    { asked: 1, phases: [{}], comes: [{ phase: 1, repair: false }] },
  ])("is $comes for phase $asked", ({ asked, phases, comes }) => {
    expect(roundOf(phases).toOpenAlone(asked)).toEqual(comes);
  });
});
