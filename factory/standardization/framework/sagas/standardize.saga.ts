import { assign, fromPromise, setup } from "xstate";
import { runSaga, sagaStep } from "../../../shared/framework/saga.ts";
import type { ArchiveFinding, ClosingOrder, DeltaSpec, StandingChange } from "../../application/repository-interfaces/standardization.repository-interface.ts";
import type { StandardizeWorkOrderUseCase } from "../../application/use-cases/standardize-work-order.use-case.ts";

type Publication = { issues: number[]; url: string };
type ArchiveRun = { success: boolean; output: string };
type Closed = { change: string; place: "archived" | "still active"; archivedAs?: string; reason?: string; closing?: string };

type StandardizationOperations = {
  standardize: StandardizeWorkOrderUseCase;
  listOrders(): Promise<ClosingOrder[]>;
  validate(name: string): Promise<ArchiveFinding[]>;
  raise(name: string, block: string, message: string): Promise<void>;
  /** Archives the change in GitHub and gives its issues, the plan's first, and the plan's address; null when it lives in the folder. */
  publish(name: string, origin: string): Promise<Publication | null>;
  archive(name: string, origin: string): Promise<ArchiveRun>;
  /** Takes an archived change out of the repository: GitHub holds it. */
  removeArchived(origin: string): Promise<void>;
  makeGauges(): Promise<void>;
  today(): string;
};

type Input = StandardizationOperations & { order: ClosingOrder; origin: string };
type Context = Input & { edits: StandingChange[]; deltas: DeltaSpec[]; publication: Publication | null; failure?: unknown; reason?: string };

const originOf = ({ origin, publication }: Context) => ({ name: origin, ...(publication ? { url: publication.url } : {}) });

const closingLine = (issues: number[]): string => issues.map((issue, index) => `${index ? "closes" : "Closes"} #${issue}`).join(", ");

const standardize = setup({
  types: {} as { input: Input; context: Context; output: Closed },
  actors: {
    inspect: fromPromise(({ input }: { input: Input }) => input.standardize.certificateHold(input.order.name)),
    validate: fromPromise(async ({ input }: { input: Input }) => {
      const { name } = input.order;
      const findings = await input.validate(name);

      for (const { block, message } of input.standardize.staleTags(findings)) await input.raise(name, block, message);

      return input.standardize.validationHold(findings);
    }),
    publish: fromPromise(({ input }: { input: Input }) => input.publish(input.order.name, input.origin)),
    plan: fromPromise(async ({ input }: { input: Context }) => ({
      edits: await input.standardize.execute(input.order, originOf(input)),
      deltas: await input.standardize.listDeltas(input.order.name),
    })),
    apply: fromPromise(({ input }: { input: Context }) => input.standardize.apply(input.edits)),
    archive: fromPromise(({ input }: { input: Input }) => input.archive(input.order.name, input.origin)),
    stamp: fromPromise(({ input }: { input: Context }) => input.standardize.stampRequirements(input.deltas, originOf(input))),
    remove: fromPromise(({ input }: { input: Context }) => input.removeArchived(input.origin)),
    drop: fromPromise(({ input }: { input: Input }) => input.standardize.dropRecords(input.order.name)),
    undo: fromPromise(({ input }: { input: Context }) => input.standardize.undo(input.edits)),
  },
}).createMachine({
  context: ({ input }) => ({ ...input, edits: [], deltas: [], publication: null }),
  initial: "inspecting",
  states: {
    inspecting: {
      invoke: {
        ...sagaStep(),
        src: "inspect",
        onDone: [
          { guard: ({ event }) => Boolean(event.output), target: "done", actions: assign({ reason: ({ event }) => event.output }) },
          { target: "validating" },
        ],
      },
    },
    validating: {
      invoke: {
        ...sagaStep(),
        src: "validate",
        onDone: [
          { guard: ({ event }) => Boolean(event.output), target: "done", actions: assign({ reason: ({ event }) => event.output }) },
          { target: "publishing" },
        ],
      },
    },
    publishing: {
      invoke: {
        src: "publish",
        input: ({ context }) => context,
        onDone: {
          target: "planning",
          actions: assign({ publication: ({ event }) => event.output }),
        },
        onError: {
          target: "done",
          actions: assign({ reason: ({ context, event }) =>
            `${context.order.name} could not be published: ${event.error instanceof Error ? event.error.message : String(event.error)}` }),
        },
      },
    },
    planning: {
      invoke: {
        ...sagaStep(),
        src: "plan",
        onDone: { target: "standardizing", actions: assign(({ event }) => event.output) },
      },
    },
    standardizing: {
      invoke: {
        src: "apply",
        input: ({ context }) => context,
        onDone: "archiving",
        onError: { target: "compensating", actions: assign({ failure: ({ event }) => event.error }) },
      },
    },
    archiving: {
      invoke: {
        src: "archive",
        input: ({ context }) => context,
        onDone: [
          { guard: ({ event }) => event.output.success, target: "stamping" },
          { target: "compensating", actions: assign({ reason: ({ event }) => `the specification tool did not archive it:\n${event.output.output}` }) },
        ],
        onError: { target: "compensating", actions: assign({ failure: ({ event }) => event.error }) },
      },
    },
    stamping: {
      invoke: {
        ...sagaStep(),
        src: "stamp",
        onDone: [
          { guard: ({ context }) => context.publication !== null, target: "removing" },
          { target: "dropping" },
        ],
      },
    },
    removing: { invoke: { ...sagaStep(), src: "remove", onDone: "dropping" } },
    // The change is archived: records left in the checkout undo nothing, and nobody reads them again.
    dropping: { invoke: { src: "drop", input: ({ context }) => context, onDone: "done", onError: "done" } },
    compensating: {
      invoke: {
        src: "undo",
        input: ({ context }) => context,
        onDone: [
          { guard: ({ context }) => "failure" in context, actions: ({ context }) => { throw context.failure; } },
          { target: "done" },
        ],
        onError: { actions: ({ context, event }) => {
          throw new AggregateError([context.failure ?? context.reason, event.error], `Unable to restore standard work for ${context.order.name}`);
        } },
      },
    },
    done: { type: "final" },
  },
  output: ({ context }): Closed => context.reason
    ? { change: context.order.name, place: "still active", reason: context.reason }
    : { change: context.order.name, place: "archived", archivedAs: context.origin, ...(context.publication ? { closing: closingLine(context.publication.issues) } : {}) },
});

export class StandardizeSaga {
  private readonly operations: StandardizationOperations;

  constructor(operations: StandardizationOperations) {
    this.operations = operations;
  }

  async execute(name?: string, { date = this.operations.today() }: { date?: string } = {}): Promise<Closed[]> {
    const active = await this.operations.listOrders();
    const names = name ? [name] : this.operations.standardize.closingOrder(active);
    const result: Closed[] = [];

    for (const change of names) {
      const order = (await this.operations.listOrders()).find((candidate) => candidate.name === change);

      result.push(order
        ? await runSaga(standardize, { ...this.operations, order, origin: `${date}-${change}` })
        : { change, place: "still active", reason: "no active change has that name" });
    }

    if (result.some(({ place }) => place === "archived")) await this.operations.makeGauges();

    return result;
  }
}
