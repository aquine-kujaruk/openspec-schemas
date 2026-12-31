import { describe, expect, it } from "vitest";
import { parsePlan } from "../../../../domain/schemas/plan-document.schema.ts";
import type { StageMarkParams, TopologyParams } from "../../../../domain/schemas/route.schema.ts";
import { RouteValueObject } from "../../../../domain/value-objects/route.value-object.ts";

const CORE = ["app-domain", "infrastructure", "adapters"];
const BACKEND: TopologyParams = { "backend-framework": CORE, modules: [...CORE, "backend-framework"] };

const CROSSING: TopologyParams = Object.fromEntries(["api", "web"].map((product) => [`${product}/modules`, [`${product}/app-domain`]]));
const CROSSED = ["api/app-domain", "api/modules", "web/app-domain", "web/modules", ""];

type Written = { line?: string; text?: string; done?: boolean };

/** A plan with one phase per workstream, each titled after the one it builds; `""` names none. */
const planOf = (workstreams: string[], written: Record<number, Written> = {}) => parsePlan([
  "# Add orders", "## Phases",
  ...workstreams.flatMap((workstream, index) => {
    const { line, text = "It is built.", done = false } = written[index + 1] ?? {};

    return [
      `### Phase ${index + 1}: Part ${index + 1}`, ...(line ? [`**Waits for** ${line}`] : []), text,
      `#### Seams of ${index + 1}`, "The seams.", `- [${done ? "x" : " "}] ${workstream ? `${workstream}: ` : ""}write \`Order\``,
    ];
  }),
].join("\n\n"));

const link = (...numbers: number[]) => numbers.map((number) => `[phase ${number}](#phase-${number}-part-${number})`).join(", ");

const routeOf = (
  plan: ReturnType<typeof planOf>, topology: TopologyParams,
  { started, marks = {}, closings = [] }: { started?: number; marks?: Record<number, StageMarkParams>; closings?: number[] } = {},
) => RouteValueObject.from({ change: "add-orders", plan, topology, started, marks, closings });

const waitsOf = (route: RouteValueObject) => route.phases.map(({ waitsFor }) => waitsFor);

describe("what the phases of a change wait for", () => {
  it.each([
    { workstreams: [...CORE, "backend-framework", "modules"], waits: [[], [], [], [1, 2, 3], [1, 2, 3, 4]] },
    { workstreams: ["app-domain", "modules"], waits: [[], [1]] },
    { workstreams: ["infrastructure", "backend-framework"], waits: [[], [1]] },
    { workstreams: ["backend-framework"], waits: [[]] },
    { workstreams: ["", "", ""], waits: [[], [1], [1, 2]] },
  ])("is $waits with the phases $workstreams", ({ workstreams, waits }) => {
    const route = routeOf(planOf(workstreams), BACKEND);

    expect(waitsOf(route)).toEqual(waits);
    expect(route.phases.map(({ aggregator }) => aggregator)).toEqual(waits.map((awaited) => awaited.length > 0));
    expect(route.faults).toEqual([]);
  });

  it.each([
    { phase: 4, line: undefined, waits: [3] },
    { phase: 4, line: link(2), waits: [2, 3] },
    { phase: 4, line: "nothing", waits: [3] },
    { phase: 2, line: undefined, waits: [1] },
    { phase: 5, line: undefined, waits: [1, 2, 3, 4] },
    { phase: 5, line: link(4), waits: [4] },
    { phase: 5, line: "nothing", waits: [] },
  ])("is $waits for phase $phase of two products whose line says $line", ({ phase, line, waits }) => {
    const route = routeOf(planOf(CROSSED, { [phase]: { line } }), CROSSING);

    expect(route.stage(phase)?.waitsFor).toEqual(waits);
    expect(route.faults).toEqual([]);
  });

  it("reaches through the phases between", () => {
    const route = routeOf(planOf(CROSSED, { 4: { line: link(2) } }), CROSSING);

    expect([route.waits(4, 1), route.waits(4, 2), route.waits(1, 4), route.waits(3, 1)]).toEqual([true, true, false, false]);
  });

  it("gives each phase the product and the workstream it builds", () => {
    expect(routeOf(planOf(CROSSED), CROSSING).phases.map(({ product, workstream }) => [product, workstream]))
      .toEqual([["api", "app-domain"], ["api", "modules"], ["web", "app-domain"], ["web", "modules"], [undefined, undefined]]);
  });
});

describe("how far each phase is", () => {
  const four = ["app-domain", "infrastructure", "backend-framework", "modules"];
  const ticked = (...numbers: number[]) => planOf(four, Object.fromEntries(numbers.map((number) => [number, { done: true }])));

  it.each<{ closed: number[]; ticks?: number[]; started?: number; marks?: Record<number, StageMarkParams>; states: string[]; mayStart: number[] }>([
    { closed: [], states: ["ready", "ready", "waiting", "waiting"], mayStart: [1, 2] },
    { closed: [], started: 1, states: ["building", "ready", "waiting", "waiting"], mayStart: [2] },
    { closed: [1], states: ["closed", "ready", "waiting", "waiting"], mayStart: [2] },
    { closed: [1], started: 1, states: ["closed", "ready", "waiting", "waiting"], mayStart: [2] },
    { closed: [1, 2], states: ["closed", "closed", "ready", "waiting"], mayStart: [3] },
    { closed: [1, 2, 3], states: ["closed", "closed", "closed", "ready"], mayStart: [4] },
    { closed: [1, 2, 3, 4], states: ["closed", "closed", "closed", "closed"], mayStart: [] },
    { closed: [], marks: { 1: "building" }, states: ["building", "ready", "waiting", "waiting"], mayStart: [2] },
    { closed: [2], marks: { 1: "closed" }, states: ["closed", "closed", "ready", "waiting"], mayStart: [3] },
    { closed: [1], marks: { 1: "building" }, states: ["closed", "ready", "waiting", "waiting"], mayStart: [2] },
    { closed: [], ticks: [1, 2], states: ["ready", "ready", "waiting", "waiting"], mayStart: [1, 2] },
    { closed: [1], ticks: [], states: ["ready", "ready", "waiting", "waiting"], mayStart: [1, 2] },
  ])("is $states with $closed closed by a commit, $ticks ticked in place of them, $started started here and the marks $marks", ({ closed, ticks = closed, started, marks, states, mayStart }) => {
    const route = routeOf(ticked(...ticks), BACKEND, { started, marks, closings: closed });

    expect(route.phases.map(({ state }) => state)).toEqual(states);
    expect(route.mayStart).toEqual(mayStart);
    expect(route.phases.map(({ mark }) => mark)).toEqual([1, 2, 3, 4].map((number) => marks?.[number]));
    expect(route.stage(1)?.tasks).toEqual(ticks.includes(1) ? { done: 1, pending: 0 } : { done: 0, pending: 1 });
  });
});

describe("what a phase reads from the others", () => {
  it.each([
    { linked: "the heading of a phase", text: link(1), reads: [{ phase: 1, heading: "Phase 1: Part 1" }] },
    { linked: "a section", text: "[seams](#seams-of-1) and again [them](#seams-of-1)", reads: [{ phase: 1, heading: "Seams of 1" }] },
    { linked: "its own section", text: "[seams](#seams-of-2)", reads: [] },
    { linked: "a delta spec", text: "[spec](specs/orders/list-orders/spec.md)", reads: [] },
    { linked: "a heading in code", text: "`[seams](#seams-of-1)`", reads: [] },
  ])("is $reads when it links $linked", ({ text, reads }) => {
    expect(routeOf(planOf(["app-domain", "modules"], { 2: { text } }), BACKEND).stage(2)?.reads).toEqual(reads);
  });
});

describe("what is wrong with the waits of a plan", () => {
  it.each<{ fault: string; written: NonNullable<Parameters<typeof planOf>[1]>; found: [string, number][] }>([
    { fault: "a wait of a phase that joins nothing", written: { 3: { line: link(2) } }, found: [["only-an-aggregator-waits", 3]] },
    { fault: "a wait that is no phase", written: { 4: { line: "[seams](#seams-of-2)" } }, found: [["only-an-aggregator-waits", 4]] },
    { fault: "a wait that links nothing", written: { 4: { line: "the server" } }, found: [["only-an-aggregator-waits", 4]] },
    { fault: "a circle", written: { 2: { line: link(4) }, 4: { line: link(2) } }, found: [["only-an-aggregator-waits", 2], ["phase-follows-its-waits", 2]] },
  ])("names $fault", ({ written, found }) => {
    expect(routeOf(planOf(CROSSED, written), CROSSING).faults.map(({ rule, phase }) => [rule, phase])).toEqual(found);
  });

  it("names a phase written before one it waits for", () => {
    const { faults } = routeOf(planOf(["app-domain", "modules", "backend-framework"]), BACKEND);

    expect(faults).toEqual([{
      rule: "phase-follows-its-waits", phase: 2, message: "Phase 2: Part 2 is written before Phase 3: Part 3, which it waits for: write it after",
    }]);
  });
});
