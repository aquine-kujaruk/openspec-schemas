import { assign, createActor, fromPromise, setup, toPromise } from "xstate";
import type { StageHoldOutcome, StageInspection } from "../../application/use-cases/hold-stage.use-case.ts";
import type { StageHoldValueObject } from "../../domain/value-objects/stage-hold.value-object.ts";

type HoldOperations = {
  loadStages(): Promise<StageInspection[]>;
  check(helper: boolean, stages: StageInspection[]): Promise<StageHoldOutcome>;
  raise(change: string, findings: string[]): Promise<void>;
};

type HoldInput = HoldOperations & { helper: boolean };
type HoldContext = HoldInput & { stages: StageInspection[]; result?: StageHoldOutcome };

const holdStage = setup({
  types: {} as { input: HoldInput; context: HoldContext; output: StageHoldValueObject },
  actors: {
    load: fromPromise(({ input }: { input: HoldInput }) => input.loadStages()),
    check: fromPromise(({ input }: { input: HoldContext }) => input.check(input.helper, input.stages)),
    feedback: fromPromise(async ({ input }: { input: HoldContext }) => {
      for (const { change, findings } of input.result!.feedback) await input.raise(change, findings);
    }),
  },
}).createMachine({
  context: ({ input }) => ({ ...input, stages: [] }),
  initial: "loading",
  states: {
    loading: {
      invoke: {
        src: "load",
        input: ({ context }) => context,
        onDone: { target: "checking", actions: assign({ stages: ({ event }) => event.output }) },
        onError: { actions: ({ event }) => { throw event.error; } },
      },
    },
    checking: {
      invoke: {
        src: "check",
        input: ({ context }) => context,
        onDone: [
          { guard: ({ event }) => event.output.feedback.length > 0, target: "raisingFeedback", actions: assign({ result: ({ event }) => event.output }) },
          { target: "done", actions: assign({ result: ({ event }) => event.output }) },
        ],
        onError: { actions: ({ event }) => { throw event.error; } },
      },
    },
    raisingFeedback: {
      invoke: {
        src: "feedback",
        input: ({ context }) => context,
        onDone: "done",
        onError: { actions: ({ event }) => { throw event.error; } },
      },
    },
    done: { type: "final" },
  },
  output: ({ context }) => context.result!.hold,
});

export class HoldStageSaga {
  private readonly operations: HoldOperations;

  constructor(operations: HoldOperations) {
    this.operations = operations;
  }

  execute(helper = false): Promise<StageHoldValueObject> {
    return toPromise(createActor(holdStage, { input: { ...this.operations, helper } }).start());
  }
}
