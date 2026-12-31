import { parsePlan } from "../../../../shared/domain/schemas/plan-document.schema.ts";
import type { TopologyParams } from "../../../../shared/domain/schemas/route.schema.ts";
import { RouteValueObject, SEAMS } from "../../../../shared/domain/value-objects/route.value-object.ts";
import type { StageCheckoutRepositoryInterface } from "../../../application/repository-interfaces/stage-checkout.repository-interface.ts";
import type { CheckoutPlaceParams, RaisedParams, StageCheckoutParams } from "../../../domain/schemas/stage-checkout.schema.ts";
import { BACKEND } from "../planned-change.fixture.ts";

/** What one checkout of a phase holds. */
export type Held = { commits: Commit[]; uncommitted: string[]; pending: string[]; lacking: string[]; raised: RaisedParams[]; text?: string; environment?: string; started?: boolean };

/** A commit and, when it is one of the factory, what it closes. */
export type Commit = { id: string; closes?: number; files?: string[]; parents?: string[]; trailers?: string[] };

/** What git and GitHub hold of one repository with one change, whose branch is `history`. */
export class InMemoryStageCheckoutRepository implements StageCheckoutRepositoryInterface {
  change = "add-orders";
  plan = "";
  topology: TopologyParams = BACKEND;
  where: CheckoutPlaceParams = { home: "/home/ana", repository: "shop", declared: false };
  /** The commits of the branch of the change, the last one at the end. */
  history: Commit[] = [];
  /** What each phase lacks in the checkout of the change though its commit is in the history. */
  readonly stale = new Map<number, string[]>();
  faults: string[] = [];
  builders = [...Object.keys(BACKEND), "seams", "phase"].map((kind) => `factory-${kind}`);
  /** The `.env` of the original checkout. */
  environment?: string;
  /** The step of the preparation of a phase that fails. */
  readonly failing = new Map<number, string>();
  /** A merge another call left running. */
  running: Promise<unknown> = Promise.resolve();
  readonly open: StageCheckoutParams[] = [];
  readonly held = new Map<string, Held>();
  /** Every branch of a phase, with the commits it adds to the change. */
  readonly branches = new Map<string, Commit[]>();
  readonly made: StageCheckoutParams[] = [];
  /** What was raised in a checkout and reached the change. */
  readonly taken: RaisedParams[] = [];
  readonly raised: { phase: number; says: string }[] = [];
  readonly released: number[] = [];

  /** A closing commit of each phase in the branch of the change. */
  close(...phases: number[]): void {
    this.history.push(...phases.map((closes) => ({ id: `c10${closes}`, closes, files: [`part-${closes}.ts`] })));
  }

  /** A checkout already open, as an earlier call left it. */
  hold(checkout: StageCheckoutParams, held: Partial<Held> = {}): Held {
    const whole: Held = { commits: [], uncommitted: [], pending: [], lacking: [], raised: [], ...held };
    this.open.push(checkout);
    this.held.set(checkout.checkout, whole);
    this.branches.set(checkout.branch, whole.commits);

    return whole;
  }

  heldBy({ checkout }: StageCheckoutParams): Held {
    return this.held.get(checkout)!;
  }

  private get closings(): number[] {
    return this.history.flatMap(({ closes }) => closes ?? []);
  }

  async getPlace() {
    return this.where;
  }

  async routeOf(change: string) {
    if (change !== this.change) return undefined;
    const { phases, mayStart } = RouteValueObject.from({ change, plan: parsePlan(this.plan), topology: this.topology, started: undefined, marks: {}, closings: this.closings });

    return { change, phases, mayStart, marks: "none" as const };
  }

  async standingOf() {
    return [SEAMS, ...parsePlan(this.plan).phases.map(({ number }) => number)].map((number) => {
      const closed = this.closings.includes(number);
      const lacking = closed ? this.stale.get(number) ?? [] : ["it has no closing commit"];

      return { number, closed, certified: closed && !lacking.length, lacking };
    });
  }

  async standingIn(_change: string, checkout: StageCheckoutParams) {
    const { commits, lacking } = this.heldBy(checkout);
    const closed = commits.some(({ closes }) => closes === checkout.phase);

    return { number: checkout.phase, closed, certified: closed && !lacking.length, lacking: closed ? lacking : ["it has no closing commit"] };
  }

  async listOpened(change: string) {
    return change === this.change ? [...this.open] : [];
  }

  async faultsOf() {
    return this.faults;
  }

  async installedBuilders() {
    return this.builders;
  }

  async listOrderable() {
    const kinds = Object.keys(BACKEND);

    return [...kinds, "seams", "phase", "step", ...["api", "web"].flatMap((product) => kinds.map((kind) => `${product}/${kind}`))];
  }

  async makeCheckout(_change: string, checkout: StageCheckoutParams) {
    this.made.push(checkout);
    const kept = this.branches.get(checkout.branch) ?? [];
    this.hold(checkout, { commits: kept, environment: this.environment, started: true });
    const failing = this.failing.get(checkout.phase);

    return failing ? { success: false, output: failing } : { success: true, output: "" };
  }

  async pendingOf(_change: string, checkout: StageCheckoutParams) {
    return this.heldBy(checkout).pending;
  }

  async uncommittedOf(checkout: StageCheckoutParams) {
    return this.heldBy(checkout).uncommitted;
  }

  async closeSeams(_change: string, checkout: StageCheckoutParams) {
    const held = this.heldBy(checkout);
    held.commits.push({ id: "c100", closes: SEAMS, files: held.uncommitted, trailers: [`Factory-Stage: ${this.change} 0`] });
    held.uncommitted = [];

    return { commit: "c100" };
  }

  async mergeCheckout(checkout: StageCheckoutParams) {
    const turn = this.running.then(() => this.mergeNow(checkout));
    this.running = turn;

    return turn;
  }

  private mergeNow(checkout: StageCheckoutParams): { commit: string } | { conflict: string[] } {
    const { commits } = this.heldBy(checkout);
    const files = commits.flatMap((commit) => commit.files ?? []);
    const conflict = this.history.flatMap((commit) => commit.files ?? []).filter((file) => files.includes(file));
    if (conflict.length) return { conflict };

    const id = `m${checkout.phase}`;
    this.history.push(...commits, { id, parents: [this.history.at(-1)?.id ?? "root", commits.at(-1)!.id] });

    return { commit: id };
  }

  async bringText(_change: string, checkout: StageCheckoutParams) {
    const { text } = this.heldBy(checkout);
    if (text) this.plan = this.plan.replace(new RegExp(`### Phase ${checkout.phase}:[^]*?(?=\\n### Phase |$)`), text);
  }

  async putAway(_change: string, checkout: StageCheckoutParams) {
    const held = this.heldBy(checkout);
    if (held.uncommitted.length) held.commits.push({ id: `w${checkout.phase}`, files: held.uncommitted });
    held.uncommitted = [];

    return { kept: held.commits.length > 0 };
  }

  async removeCheckout(_change: string, checkout: StageCheckoutParams, { keepBranch }: { keepBranch: boolean }) {
    this.open.splice(this.open.findIndex(({ checkout: folder }) => folder === checkout.checkout), 1);
    this.held.delete(checkout.checkout);
    if (!keepBranch) this.branches.delete(checkout.branch);
  }

  async releasePhase(_change: string, phase: number) {
    this.released.push(phase);
  }

  async raisedIn(_change: string, checkout: StageCheckoutParams) {
    return this.heldBy(checkout).raised;
  }

  async takeFeedback(_change: string, checkout: StageCheckoutParams) {
    this.taken.push(...this.heldBy(checkout).raised.splice(0));
  }

  async raiseFeedback(_change: string, phase: number, says: string) {
    this.raised.push({ phase, says });
  }
}
