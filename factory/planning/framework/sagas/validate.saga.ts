import { assign, createActor, fromPromise, setup, toPromise } from "xstate";
import type { WorkOrderProcess } from "../../application/repository-interfaces/work-order-assessment.repository-interface.ts";
import type { VerdictParams } from "../../domain/schemas/work-order-assessment.schema.ts";

type ValidationOperations = {
  processOf(root: string, name: string): Promise<WorkOrderProcess>;
  validate(root: string, name: string, process: WorkOrderProcess): Promise<VerdictParams>;
};

type ValidationInput = ValidationOperations & { root: string; name: string };
type ValidationContext = ValidationInput & { process?: WorkOrderProcess; verdict?: VerdictParams };

const validate = setup({
  types: {} as { input: ValidationInput; context: ValidationContext; output: VerdictParams },
  actors: {
    process: fromPromise(({ input }: { input: ValidationInput }) => input.processOf(input.root, input.name)),
    assess: fromPromise(({ input }: { input: ValidationContext }) => input.validate(input.root, input.name, input.process!)),
  },
}).createMachine({
  context: ({ input }) => input,
  initial: "loadingProcess",
  states: {
    loadingProcess: {
      invoke: {
        src: "process",
        input: ({ context }) => context,
        onDone: { target: "assessing", actions: assign({ process: ({ event }) => event.output }) },
        onError: { actions: ({ event }) => { throw event.error; } },
      },
    },
    assessing: {
      invoke: {
        src: "assess",
        input: ({ context }) => context,
        onDone: { target: "done", actions: assign({ verdict: ({ event }) => event.output }) },
        onError: { actions: ({ event }) => { throw event.error; } },
      },
    },
    done: { type: "final" },
  },
  output: ({ context }) => context.verdict!,
});

export class ValidateSaga {
  private readonly operations: ValidationOperations;

  constructor(operations: ValidationOperations) {
    this.operations = operations;
  }

  execute(root: string, name: string): Promise<VerdictParams> {
    return toPromise(createActor(validate, { input: { ...this.operations, root, name } }).start());
  }
}
