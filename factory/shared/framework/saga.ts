import { assign, createActor, fromPromise, setup, toPromise, type AnyActorLogic, type InputFrom } from "xstate";

export function sagaStep() {
  return {
    input: <Context>({ context }: { context: Context }): Context => context,
    onError: {
      actions: ({ event }: { event: { error: unknown } }): never => { throw event.error; },
    },
  };
}

export function runSaga<Logic extends AnyActorLogic>(logic: Logic, input: InputFrom<Logic>) {
  return toPromise(createActor(logic, { input }).start());
}

type SagaStages<Input, Prepared, Result> = {
  prepare(input: Input): Promise<Prepared>;
  execute(input: Input, prepared: Prepared): Promise<Result>;
  finish?: {
    needed(result: Result): boolean;
    execute(input: Input, result: Result): Promise<void>;
  };
};

export function stagedSaga<Input, Prepared, Result>(stages: SagaStages<Input, Prepared, Result>) {
  type Context = { input: Input; prepared?: Prepared; result?: Result };

  const workflow = setup({
    types: {} as { input: Input; context: Context; output: Result },
    actors: {
      prepare: fromPromise(({ input }: { input: Context }) => stages.prepare(input.input)),
      execute: fromPromise(({ input }: { input: Context }) => stages.execute(input.input, input.prepared!)),
      finish: fromPromise(async ({ input }: { input: Context }) => {
        await stages.finish?.execute(input.input, input.result!);
      }),
    },
  }).createMachine({
    context: ({ input }) => ({ input }),
    initial: "preparing",
    states: {
      preparing: {
        invoke: {
          src: "prepare",
          ...sagaStep(),
          onDone: { target: "executing", actions: assign({ prepared: ({ event }) => event.output }) },
        },
      },
      executing: {
        invoke: {
          src: "execute",
          ...sagaStep(),
          onDone: [
            { guard: ({ event }) => stages.finish?.needed(event.output) === true, target: "finishing", actions: assign({ result: ({ event }) => event.output }) },
            { target: "done", actions: assign({ result: ({ event }) => event.output }) },
          ],
        },
      },
      finishing: { invoke: { src: "finish", ...sagaStep(), onDone: "done" } },
      done: { type: "final" },
    },
    output: ({ context }) => context.result!,
  });

  return (input: Input) => runSaga(workflow, input);
}

type InspectionSteps<Input, Loaded, Finding, Outcome> = {
  load(input: Input): Promise<Loaded>;
  inspect(input: Input, loaded: Loaded): Promise<Outcome>;
  raise(input: Input, finding: Finding): Promise<void>;
};

export function inspectWithFeedback<Input, Loaded, Finding, Outcome extends { feedback: readonly Finding[] }>(
  steps: InspectionSteps<Input, Loaded, Finding, Outcome>,
) {
  return stagedSaga({
    prepare: steps.load,
    execute: steps.inspect,
    finish: {
      needed: (outcome) => outcome.feedback.length > 0,
      async execute(input, outcome) {
        for (const finding of outcome.feedback) await steps.raise(input, finding);
      },
    },
  });
}
