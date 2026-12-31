type CallOptions = { agentType?: string; model?: string; label?: string; phase?: string; schema?: { required?: string[] }; isolation?: string };
export type WorkflowCall = CallOptions & { prompt: string };

/** What a test answers to a call; nothing stands for a helper that died. */
type Answer = (call: WorkflowCall) => unknown;

type Script = (agent: unknown, parallel: unknown, pipeline: unknown, args: unknown) => Promise<unknown>;

const settled = async (job: () => unknown): Promise<unknown> => {
  try {
    return await job();
  } catch {
    return null;
  }
};

/** Runs the body of a saved workflow as Claude Code does, over the answers of a test, and records each call it makes and how many jobs it runs at once. */
export async function runWorkflow(script: string, args: unknown, answer: Answer) {
  const calls: WorkflowCall[] = [];
  /** How many jobs each `parallel` was given. */
  const together: number[] = [];

  const agent = async (prompt: string, options: CallOptions = {}) => {
    const call = { prompt, ...options };
    calls.push(call);

    return (await answer(call)) ?? null;
  };

  const parallel = (jobs: (() => unknown)[]) => {
    together.push(jobs.length);

    return Promise.all(jobs.map(settled));
  };

  const pipeline = (items: unknown[], ...stages: ((previous: unknown, item: unknown, index: number) => unknown)[]) =>
    Promise.all(items.map((item, index) => settled(() => stages.reduce<Promise<unknown>>(async (previous, stage) => stage(await previous, item, index), Promise.resolve(item)))));

  const AsyncFunction = Object.getPrototypeOf(async () => undefined).constructor as new (...text: string[]) => Script;
  const body = new AsyncFunction("agent", "parallel", "pipeline", "args", script.replace(/^export const meta/m, "const meta"));

  return { result: await body(agent, parallel, pipeline, args), calls, together };
}
