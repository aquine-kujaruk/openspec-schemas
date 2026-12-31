// Synced by feat2test. Matching step implementations are preserved.

import { expect } from "vitest";
import type { RouteParams, TopologyParams } from "../../../shared/domain/schemas/route.schema.ts";
import { RouteValueObject } from "../../../shared/domain/value-objects/route.value-object.ts";
import { RouteWorkOrderUseCase } from "../../application/use-cases/route-work-order.use-case.ts";
import { BACKEND, FOUR, headingLink, numbersOf, planText, topologyOf, type PlannedPhase } from "./planned-change.fixture.ts";
import { InMemoryStageStartRepository } from "./repositories/in-memory-stage-start.repository.ts";
import { InMemoryWorkOrderRepository } from "./repositories/in-memory-work-order.repository.ts";

const CHANGE = "add-orders";

export function createSteps() {
  const orders = new InMemoryWorkOrderRepository();
  const starts = new InMemoryStageStartRepository();
  let planned: PlannedPhase[] = [];
  let topology: TopologyParams = BACKEND;
  let route: RouteParams | null = null;
  let told: string[] = [];
  let asked = CHANGE;
  let seen: RouteParams["phases"][number] | undefined;

  const numbered = (named: string) => numbersOf(planText(planned), named);
  const phaseOf = (named: string) => route!.phases.find(({ number }) => number === numbered(named)[0])!;

  const read = async (change = CHANGE) => {
    if (planned.length) orders.seed({ name: CHANGE, plan: planText(planned) });
    route = await new RouteWorkOrderUseCase(orders, starts).execute(change, topology);
  };

  return {
    // Context
    changeWithPhasesOf(phases: string): void {
      planned = phases.split(", ").map((workstream) => ({ workstream }));
    },
    crossingChangeWithFivePhases(): void {
      topology = topologyOf(["api", "web"]);
      planned = [...["api/app-domain", "api/modules", "web/app-domain", "web/modules"].map((workstream) => ({ workstream })), {}];
    },
    phaseCarriesWaitLine(phase: string, line: string): void {
      if (line === "none") return;
      const awaited = line.replace(/^Waits for /, "");
      planned[numbered(phase)[0]! - 1]!.line = awaited === "nothing" ? awaited : headingLink(numbered(awaited)[0]!);
    },
    phasesClosedByCommit(closed: string): void {
      for (const number of numbered(closed)) {
        planned[number - 1]!.done = true;
        starts.close(number);
      }
    },
    checkoutStarted(started: string): void {
      const [number] = numbered(started);
      if (number) starts.start(number);
    },
    changeWithTickedCore(): void {
      planned = [{ workstream: "app-domain", done: true }, { workstream: "backend-framework" }];
    },
    closingCommitAndStart(commit: string, started: string): void {
      if (commit === "in the history") starts.close(1);
      else expect(commit).toBe("missing");

      if (started === "started here") starts.start(1);
      else expect(started).toBe("not started here");
    },
    untouchedChangeOfFourPhases(): void {
      planned = FOUR.map((workstream) => ({ workstream }));
    },
    changesPlaceAndGithub(place: string, answering: string): void {
      starts.keepChangesIn(place, answering);
    },
    appDomainIssueMarked(mark: string): void {
      starts.markFirst(mark);
    },
    secondPhaseLinks(linked: string): void {
      const links: Record<string, string> = {
        "the heading of the first phase": headingLink(1),
        "a section of the first phase": "[the seams](#the-seams)",
        "a section of its own": "[the walk](#the-walk)",
        "a delta spec of the change": "[the orders](specs/orders/list-orders/spec.md)",
      };

      planned = [
        { workstream: "app-domain", text: "The orders are kept.\n\n#### The seams\n\nWhat both share." },
        { workstream: "modules", text: `It builds on ${links[linked]}.\n\n#### The walk\n\nThe orders are listed.` },
      ];
    },
    checkoutHoldsChange(holds: string, change: string): void {
      asked = change;

      if (holds === "holds") planned = FOUR.map((workstream) => ({ workstream }));
      else expect(holds).toBe("does not hold");
    },

    // Action
    async readRoute(): Promise<void> {
      await read();
    },
    async askRouteHow(how: string): Promise<void> {
      expect(["as data", "to be read"]).toContain(how);
      await read();
      told = how === "to be read" ? RouteValueObject.toLines(route!) : [];
    },
    async askRoute(change: string): Promise<void> {
      await read(change);
    },

    // Outcome
    phaseWaitsFor(phase: string, waits: string): void {
      seen = phaseOf(phase);
      expect(seen.waitsFor).toEqual(numbered(waits));
    },
    phaseIsAggregator(aggregator: string): void {
      expect(seen!.aggregator ? "yes" : "no").toBe(aggregator);
    },
    namedPhaseWaitsFor(phase: string, waits: string): void {
      expect(phaseOf(phase).waitsFor).toEqual(waits === "every phase before it" ? [1, 2, 3, 4] : numbered(waits).toSorted((left, right) => left - right));
    },
    phaseState(phase: string, state: string): void {
      expect(phaseOf(phase).state).toBe(state);
    },
    phasesThatMayStart(mayStart: string): void {
      expect(route!.mayStart).toEqual(numbered(mayStart));
    },
    corePhaseState(state: string): void {
      expect(phaseOf("app-domain").state).toBe(state);
    },
    frameworkPhaseState(waiting: string): void {
      expect(phaseOf("backend-framework").state).toBe(waiting);
    },
    marksAre(marks: string): void {
      expect(route!.marks).toBe(marks);
    },
    secondPhaseReads(reads: string): void {
      const expected: Record<string, { phase: number; heading: string }[]> = {
        "the first phase, at its heading": [{ phase: 1, heading: "Phase 1: Part 1" }],
        "the first phase, at that section": [{ phase: 1, heading: "The seams" }],
        nothing: [],
      };

      expect(route!.phases[1]!.reads).toEqual(expected[reads]);
    },
    phaseGivenAs(phase: string, given: string): void {
      if (told.length) {
        expect(told).toContain(/"(.+)"/.exec(given)![1]);

        return;
      }

      // Each part of a row is a field and its value: `waitsFor [1]`.
      const holder: Record<string, unknown> = phase === "none" ? route! : phaseOf(phase);

      for (const part of given.split(", ")) {
        const [field, value] = part.split(" ");
        const held = holder[field!];
        expect(typeof held === "string" ? held : JSON.stringify(held), field).toBe(value);
      }

      if (phase === "none") expect(Object.keys(route!)).toEqual(["change", "phases", "mayStart", "marks"]);
      else expect(Object.keys(holder)).toEqual(expect.arrayContaining(["number", "title", "workstream", "aggregator", "waitsFor", "reads", "state", "tasks"]));
    },
    routeOutcome(outcome: string): void {
      if (outcome === "given") expect(route?.change).toBe(asked);
      else expect([route, outcome]).toEqual([null, `refused, naming ${asked}`]);
    },
  };
}
