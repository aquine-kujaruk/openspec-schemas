import { StageStateSchema, type RouteParams, type RouteStageParams } from "../../../shared/domain/schemas/route.schema.ts";
import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { RouteValueObject, SEAMS } from "../../../shared/domain/value-objects/route.value-object.ts";
import { BuildRoundSchema, type BuildRoundParams } from "../schemas/build-round.schema.ts";
import { StageCheckoutValueObject } from "../value-objects/stage-checkout.value-object.ts";
import type { OpeningParams, PhaseStandingParams, StageCheckoutParams } from "../schemas/stage-checkout.schema.ts";

type Opens = { phase: number; repair: boolean };

const { closed: CLOSED, building: BUILDING, ready: READY } = StageStateSchema.enum;

const AT_ONCE = { byDefault: 3, atMost: 6 };

/** What of a change opens now, from its route, how each phase stands and the checkouts already open. */
export class BuildRoundAggregate {
  readonly route!: RouteParams;
  readonly standing!: PhaseStandingParams[];
  readonly open: StageCheckoutValueObject[];
  readonly atOnce?: number;

  constructor(props: BuildRoundParams) {
    validateSchema(this, BuildRoundSchema, props);
    this.open = props.open.map((checkout) => new StageCheckoutValueObject(checkout));
  }

  private standingOf(number: number): PhaseStandingParams | undefined {
    return this.standing.find((phase) => phase.number === number);
  }

  private isCertified(number: number): boolean {
    return this.standingOf(number)?.certified === true;
  }

  private isOpen(number: number): boolean {
    return this.open.some(({ phase }) => phase === number);
  }

  /** The seams are written before anything else is: a change that has begun without them goes on without them. */
  private get waitsForSeams(): boolean {
    const { phases } = this.route;

    return RouteValueObject.hasSeams(phases) && !this.standingOf(SEAMS)?.closed
      && phases.every(({ number, state, tasks }) => state !== CLOSED && state !== BUILDING && !tasks.done && !this.isOpen(number));
  }

  /** The phases nothing holds back but how the ones they wait for stand. */
  private get ready(): RouteStageParams[] {
    return this.route.phases.filter(({ number, state }) => state === READY && !this.isOpen(number));
  }

  /** What opens now, in the order of the plan. */
  toOpen(): Opens[] {
    if (this.waitsForSeams) return this.isOpen(SEAMS) ? [] : [{ phase: SEAMS, repair: false }];

    const free = Math.min(this.atOnce ?? AT_ONCE.byDefault, AT_ONCE.atMost) - this.open.length;

    return this.ready.filter(({ waitsFor }) => waitsFor.every((awaited) => this.isCertified(awaited)))
      .slice(0, Math.max(free, 0)).map(({ number }) => ({ phase: number, repair: false }));
  }

  /** What opening one phase alone comes to; nothing to open when it already has its checkout. */
  toOpenAlone(asked: number): Opens[] | { refused: string } {
    if (this.isOpen(asked)) return [];

    if (asked === SEAMS) {
      if (!RouteValueObject.hasSeams(this.route.phases)) return { refused: "the change has no seams: its phases read nothing of each other" };

      return this.standingOf(SEAMS)?.closed ? { refused: "phase 0 is closed" } : [{ phase: SEAMS, repair: false }];
    }

    const phase = this.route.phases.find(({ number }) => number === asked);
    if (!phase) return { refused: `the plan has no phase ${asked}` };
    if (phase.state === CLOSED) return this.isCertified(asked) ? { refused: `phase ${asked} is closed` } : [{ phase: asked, repair: true }];
    if (this.waitsForSeams) return { refused: `phase ${asked} waits for the seams, phase 0` };
    if (phase.state === BUILDING) return { refused: `another checkout builds phase ${asked}` };

    const awaited = phase.waitsFor.filter((number) => !this.isCertified(number));

    return awaited.length ? { refused: `phase ${asked} waits for phase ${awaited.join(", phase ")}` } : [{ phase: asked, repair: false }];
  }

  /** What opens for a request: one phase alone when it names it, the whole round otherwise. */
  opensFor(asked?: number): Opens[] | { refused: string } {
    return asked === undefined ? this.toOpen() : this.toOpenAlone(asked);
  }

  /** What the round answers once `made` was opened, with only the phase that was asked for when there is one. */
  answer(made: StageCheckoutParams[], asked?: number): OpeningParams {
    const { change, phases } = this.route;
    const open = [...this.open, ...made];

    if (!open.length) {
      if (phases.every(({ number, state }) => state === CLOSED && this.isCertified(number))) return { state: "built", change };

      const lacking = phases.filter(({ number, state }) => state === CLOSED && !this.isCertified(number))
        .map(({ number }) => ({ phase: number, zones: this.standingOf(number)?.lacking ?? [] }));

      if (lacking.length) return { state: "not certified", change, lacking };
    }

    const waiting = phases.filter(({ number, state }) => state !== CLOSED && !open.some(({ phase }) => phase === number)).map(({ number }) => number);

    return { state: "opened", change, open: open.filter(({ phase }) => phase === (asked ?? phase)), waiting };
  }
}
