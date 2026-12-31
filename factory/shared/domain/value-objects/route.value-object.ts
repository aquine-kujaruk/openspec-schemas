import { headingsOf, type PlanParams } from "../schemas/plan-document.schema.ts";
import { StageStateSchema, WorkedRouteSchema, type RouteFaultParams, type RouteParams, type RouteStageParams, type StageMarkParams, type StageStartParams, type StageStateParams, type TopologyParams, type WorkedRouteParams } from "../schemas/route.schema.ts";
import { validateSchema } from "../schemas/validation.schema.ts";
import { WorkCenterValueObject } from "./work-center.value-object.ts";

type Phase = PlanParams["phases"][number];

/** The number of the seams, which no phase of the plan has. */
export const SEAMS = 0;
export const SEAMS_TITLE = "The seams";

const ONLY_AGGREGATORS = "only-an-aggregator-waits";
const IN_ORDER = "phase-follows-its-waits";

/** Which phase of a change waits for which, how far each one is and which may start now. */
export class RouteValueObject {
  readonly change!: string;
  readonly phases!: RouteStageParams[];
  private readonly lineFaults!: RouteFaultParams[];

  constructor(props: WorkedRouteParams) {
    validateSchema(this, WorkedRouteSchema, props);
  }

  /** closings: the phases a closing commit of the history closed; none for whoever reads the plan alone. */
  static from({ change, plan, topology, started, marks, closings = [] }: {
    change: string; plan: PlanParams; topology: TopologyParams; started: number | undefined; marks: Record<number, StageMarkParams>; closings?: number[];
  }): RouteValueObject {
    const waits = new Map(plan.phases.map((phase) => [phase.number, this.waitsOf(phase, plan.phases, topology)]));

    // The ticks are the progress inside a phase and close nothing: the commit does, or the issue that says so.
    const isClosed = ({ number, tasks }: Phase): boolean => (closings.includes(number) && tasks.every(({ done }) => done)) || marks[number] === "closed";
    const closed = new Set(plan.phases.filter(isClosed).map(({ number }) => number));

    const stateOf = (number: number): StageStateParams => {
      if (closed.has(number)) return "closed";
      if (started === number || marks[number] === "building") return "building";

      return waits.get(number)!.every((earlier) => closed.has(earlier)) ? "ready" : "waiting";
    };

    const phases = plan.phases.map((phase) => {
      const { number, title, tasks } = phase;
      const [center] = this.centersOf(phase);
      const waitsFor = waits.get(number)!;
      const done = tasks.filter((task) => task.done).length;

      return {
        number, title, product: center?.line, workstream: center?.workstream, aggregator: waitsFor.length > 0, waitsFor,
        reads: this.readsOf(phase, plan.phases), state: stateOf(number), tasks: { done, pending: tasks.length - done }, mark: marks[number],
      };
    });

    return new RouteValueObject({ change, phases, lineFaults: plan.phases.flatMap((phase) => this.lineFaultsOf(phase, plan.phases, topology)) });
  }

  private static centersOf({ tasks }: Phase): WorkCenterValueObject[] {
    return [...new Set(tasks.flatMap(({ workstream }) => workstream ?? []))].map((id) => WorkCenterValueObject.named(id));
  }

  /** The workstreams a phase waits for by its schema; undefined for a phase that names none. */
  private static awaitedBy(phase: Phase, topology: TopologyParams): string[] | undefined {
    const centers = this.centersOf(phase);

    return centers.length ? centers.flatMap(({ id }) => topology[id] ?? []) : undefined;
  }

  private static waitsOf(phase: Phase, phases: Phase[], topology: TopologyParams): number[] {
    const awaited = this.awaitedBy(phase, topology);
    const linked = phases.filter(({ anchor }) => phase.waits?.includes(anchor));

    const named = awaited
      ? phases.filter((other) => other !== phase && this.centersOf(other).some(({ id }) => awaited.includes(id)))
      : phases.slice(0, phase.waits ? 0 : phases.indexOf(phase));

    // A line in a phase that joins nothing is a fault, never a wait.
    const waited = awaited?.length === 0 ? named : [...named, ...linked];

    return phases.filter((other) => waited.includes(other)).map(({ number }) => number);
  }

  /** What its text links in the text of another phase. */
  private static readsOf(phase: Phase, phases: Phase[]): RouteStageParams["reads"] {
    const others = phases.filter((other) => other !== phase).flatMap(({ number, title, anchor, text }) =>
      [{ title, anchor }, ...headingsOf(text)].map((heading) => ({ anchor: heading.anchor, read: { phase: number, heading: heading.title } })));

    return [...new Set(phase.links)].flatMap((anchor) => others.find((other) => other.anchor === anchor)?.read ?? []);
  }

  private static lineFaultsOf(phase: Phase, phases: Phase[], topology: TopologyParams): RouteFaultParams[] {
    const { number, title, waits } = phase;
    if (!waits) return [];

    if (this.awaitedBy(phase, topology)?.length === 0) return [{
      rule: ONLY_AGGREGATORS, phase: number,
      message: `${title} says what it waits for, and its workstream waits for no other: delete its line **Waits for**, or join the parts in the phase of a workstream that waits`,
    }];

    return waits.filter((anchor) => !phases.some((other) => other.anchor === anchor)).map((anchor) => ({
      rule: ONLY_AGGREGATORS, phase: number,
      message: `${title} waits for ${anchor}, which is the heading of no phase: link the heading of each phase it waits for, or say nothing`,
    }));
  }

  /** A circle is told once, by the first of its phases; a phase written before one it waits for, once for each. */
  private orderFaults(): RouteFaultParams[] {
    const circling = this.phases.filter(({ number }) => this.waits(number, number));
    const position = (number: number) => this.phases.findIndex((phase) => phase.number === number);
    const [first] = circling;

    const circle = first ? [{
      rule: ONLY_AGGREGATORS, phase: first.number,
      message: `${circling.map(({ title }) => title).join(", ")} wait for each other: take one out of a line **Waits for**`,
    }] : [];

    return [...circle, ...this.phases.flatMap(({ number, title, waitsFor }) =>
      waitsFor.filter((awaited) => position(awaited) > position(number)).map((awaited) => ({
        rule: IN_ORDER, phase: number, message: `${title} is written before ${this.stage(awaited)!.title}, which it waits for: write it after`,
      })))];
  }

  /** A wait with no phase, a wait of a phase that joins nothing, a circle and a phase before its wait. */
  get faults(): RouteFaultParams[] {
    return [...this.lineFaults, ...this.orderFaults()];
  }

  get mayStart(): number[] {
    return this.phases.filter(({ state }) => state === "ready").map(({ number }) => number);
  }

  /** Its phases read parts of each other, which are written before any of them: the seams, phase 0. */
  static hasSeams(phases: Pick<RouteStageParams, "reads">[]): boolean {
    return phases.some(({ reads }) => reads.length > 0);
  }

  stage(number: number): RouteStageParams | undefined {
    return this.phases.find((phase) => phase.number === number);
  }

  /** A route to be read: a line per phase, then the ones that may start and whether the marks of the issues were read. */
  static toLines({ phases, mayStart, marks }: RouteParams): string[] {
    return [
      ...phases.map(({ number, state, waitsFor }) => `${number} ${state}${waitsFor.length ? `, waits for ${waitsFor.join(", ")}` : ""}`),
      `may start now: ${mayStart.join(", ") || "none"}`,
      `marks of the issues: ${marks}`,
    ];
  }

  /** What starting the phase `asked` comes to in the checkout that started `started`: a closed one starts only to be repaired. With none asked, its own phase while it is open or else the first that may start. */
  startOf(asked: number | undefined, started: number | undefined, { repair = false } = {}): StageStartParams {
    const isOpen = (number: number): boolean => this.stage(number)?.state !== StageStateSchema.enum.closed;
    const own = started !== undefined && this.stage(started) && isOpen(started) ? started : undefined;
    if (asked === undefined && this.phases.every(({ number }) => !isOpen(number))) return { start: "nothing to build" };

    const number = asked ?? own ?? this.mayStart[0];

    if (number === SEAMS && RouteValueObject.hasSeams(this.phases)) return { start: "allowed", number };

    if (number === undefined) {
      const elsewhere = this.phases.filter(({ state }) => state === "building").map((phase) => phase.number).join(", ");

      return { start: "refused", reason: `no phase may start now: another checkout builds phase ${elsewhere}` };
    }

    const phase = this.stage(number);
    if (!phase) return { start: "refused", reason: `the plan has no phase ${number}` };
    if (repair && isOpen(number)) return { start: "refused", reason: `phase ${number} is not closed: start it without --repair` };
    if (!isOpen(number) && !repair) return { start: "refused", reason: `phase ${number} is closed` };

    if (own !== undefined && own !== number)
      return { start: "refused", reason: `phase ${own} is being built here: a phase built at the same time takes a worktree of its own` };

    const waitsFor = phase.waitsFor.filter(isOpen);

    return waitsFor.length ? { start: "waits", number, waitsFor } : { start: "allowed", number };
  }

  /** Whether `later` waits for `earlier`, directly or through others. */
  waits(later: number, earlier: number): boolean {
    const seen = new Set<number>();

    const reaches = (number: number): boolean => (this.stage(number)?.waitsFor ?? []).some((awaited) => {
      if (awaited === earlier) return true;
      if (seen.has(awaited)) return false;
      seen.add(awaited);

      return reaches(awaited);
    });

    return reaches(later);
  }
}
