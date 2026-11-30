import { assign, createActor, fromPromise, setup, toPromise } from "xstate";
import type { InspectionOptions, InspectionOutcome } from "../../application/use-cases/inspect-work-order.use-case.ts";
import type { QualityCertificateAggregate } from "../../domain/aggregates/quality-certificate.aggregate.ts";
import type { FindingParams } from "../../domain/schemas/inspect-work-order.schema.ts";

type InspectionOperations<Process> = {
  loadProcess(name: string): Promise<Process>;
  inspect(name: string, options: InspectionOptions, process: Process): Promise<InspectionOutcome>;
  raise(name: string, finding: FindingParams): Promise<void>;
};

const inspection = <Process>() => {
  type Input = InspectionOperations<Process> & { name: string; options: InspectionOptions };
  type Context = Input & { process?: Process; result?: InspectionOutcome };

  return setup({
    types: {} as { input: Input; context: Context; output: QualityCertificateAggregate },
    actors: {
      process: fromPromise(({ input }: { input: Input }) => input.loadProcess(input.name)),
      inspect: fromPromise(({ input }: { input: Context }) => input.inspect(input.name, input.options, input.process!)),
      feedback: fromPromise(async ({ input }: { input: Context }) => {
        for (const finding of input.result!.feedback) await input.raise(input.name, finding);
      }),
    },
  }).createMachine({
    context: ({ input }) => input,
    initial: "loadingProcess",
    states: {
      loadingProcess: {
        invoke: {
          src: "process",
          input: ({ context }) => context,
          onDone: { target: "inspecting", actions: assign({ process: ({ event }) => event.output }) },
          onError: { actions: ({ event }) => { throw event.error; } },
        },
      },
      inspecting: {
        invoke: {
          src: "inspect",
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
    output: ({ context }) => context.result!.certificate,
  });
};

export class InspectSaga<Process> {
  private readonly operations: InspectionOperations<Process>;
  private readonly workflow = inspection<Process>();

  constructor(operations: InspectionOperations<Process>) {
    this.operations = operations;
  }

  execute(name: string, options: InspectionOptions = {}): Promise<QualityCertificateAggregate> {
    return toPromise(createActor(this.workflow, { input: { ...this.operations, name, options } }).start());
  }
}
