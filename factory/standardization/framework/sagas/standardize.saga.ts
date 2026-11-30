import { assign, createActor, fromPromise, setup, toPromise } from "xstate";
import type { ArchiveFinding, ClosingOrder, StandingChange } from "../../application/repository-interfaces/standardization.repository-interface.ts";
import type { StandardizeWorkOrderUseCase } from "../../application/use-cases/standardize-work-order.use-case.ts";

type ArchiveRun = { success: boolean; output: string };
type Closed = { change: string; place: "archived" | "still active"; archivedAs?: string; reason?: string };

type StandardizationOperations = {
  standardize: StandardizeWorkOrderUseCase;
  listOrders(): Promise<ClosingOrder[]>;
  readCertificate(name: string): Promise<{ verdict: string; digest: string } | null>;
  currentDigest(name: string): Promise<string>;
  validate(name: string): Promise<ArchiveFinding[]>;
  raise(name: string, block: string, message: string): Promise<void>;
  archive(name: string, origin: string): Promise<ArchiveRun>;
  makeGauges(): Promise<void>;
  today(): string;
};

type Input = StandardizationOperations & { order: ClosingOrder; origin: string };
type Context = Input & { edits: StandingChange[]; failure?: unknown; reason?: string };

const standardize = setup({
  types: {} as { input: Input; context: Context; output: Closed },
  actors: {
    inspect: fromPromise(async ({ input }: { input: Input }) => {
      const { name } = input.order;

      return input.standardize.certificateHold(await input.readCertificate(name), () => input.currentDigest(name));
    }),
    validate: fromPromise(async ({ input }: { input: Input }) => {
      const { name } = input.order;
      const findings = await input.validate(name);

      for (const { block, message } of input.standardize.staleTags(findings)) await input.raise(name, block, message);

      return input.standardize.validationHold(findings);
    }),
    plan: fromPromise(({ input }: { input: Input }) => input.standardize.execute(input.order, input.origin)),
    apply: fromPromise(({ input }: { input: Context }) => input.standardize.apply(input.edits)),
    archive: fromPromise(({ input }: { input: Input }) => input.archive(input.order.name, input.origin)),
    undo: fromPromise(({ input }: { input: Context }) => input.standardize.undo(input.edits)),
  },
}).createMachine({
  context: ({ input }) => ({ ...input, edits: [] }),
  initial: "inspecting",
  states: {
    inspecting: {
      invoke: {
        src: "inspect",
        input: ({ context }) => context,
        onDone: [
          { guard: ({ event }) => Boolean(event.output), target: "done", actions: assign({ reason: ({ event }) => event.output }) },
          { target: "validating" },
        ],
        onError: { actions: ({ event }) => { throw event.error; } },
      },
    },
    validating: {
      invoke: {
        src: "validate",
        input: ({ context }) => context,
        onDone: [
          { guard: ({ event }) => Boolean(event.output), target: "done", actions: assign({ reason: ({ event }) => event.output }) },
          { target: "planning" },
        ],
        onError: { actions: ({ event }) => { throw event.error; } },
      },
    },
    planning: {
      invoke: {
        src: "plan",
        input: ({ context }) => context,
        onDone: { target: "standardizing", actions: assign({ edits: ({ event }) => event.output }) },
        onError: { actions: ({ event }) => { throw event.error; } },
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
          { guard: ({ event }) => event.output.success, target: "done" },
          { target: "compensating", actions: assign({ reason: ({ event }) => `the specification tool did not archive it:\n${event.output.output}` }) },
        ],
        onError: { target: "compensating", actions: assign({ failure: ({ event }) => event.error }) },
      },
    },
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
    : { change: context.order.name, place: "archived", archivedAs: context.origin },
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
        ? await toPromise(createActor(standardize, { input: { ...this.operations, order, origin: `${date}-${change}` } }).start())
        : { change, place: "still active", reason: "no active change has that name" });
    }

    if (result.some(({ place }) => place === "archived")) await this.operations.makeGauges();

    return result;
  }
}
