import { readFileSync } from "node:fs";
import { runWorkflow } from "./workflow-double.ts";

const script = readFileSync(new URL("../../../schemas/shared/workflows/implement.workflow.js", import.meta.url), "utf8");
export const CHANGE = "add-orders";
const COMMAND = "pnpm exec factory ";

export const checkoutOf = (phase: number, model?: string) => ({
  phase, title: `Phase ${phase}`, agentType: "factory-app-domain", checkout: `/home/ana/${CHANGE}--${phase}`, branch: `${CHANGE}--${phase}`, repair: false, ...(model ? { model } : {}),
});

export const opened = (...phases: number[]) => ({ state: "opened", change: CHANGE, open: phases.map((phase) => checkoutOf(phase)), waiting: [] });
export const BUILT = { state: "built", change: CHANGE };
export const NOT_CLOSED = { state: "not closed", findings: ["not done: write the order"] };
export const NOT_CERTIFIED = { state: "not certified", findings: ["app-domain of orders is stale"] };
export const STALE = { state: "not certified", change: CHANGE, lacking: [{ phase: 2, zones: ["app-domain of orders fails"] }] };

type Given = {
  /** What each round of `stage open` answers; an order to open one phase alone answers that phase. */
  rounds: unknown[];
  /** What each merge of the phase that is refused answers, the last one from then on. */
  merges?: unknown[];
  /** The phase whose merges answer that; the others are merged at once. */
  refused?: number;
  certified?: boolean;
  models?: Record<string, string>;
};

/** The workflow that builds a change, over a double of the commands and the builders. */
export async function build({ rounds, merges = [{ state: "merged" }], refused = 2, certified = false, models }: Given) {
  const openings = [...rounds];
  const pending = [...merges];

  const { result, calls, together } = await runWorkflow(script, { change: CHANGE, ...(models ? { models } : {}) }, ({ prompt, agentType }) => {
    if (agentType !== "factory-step") return "done";
    const [, verb, , phase] = prompt.slice(COMMAND.length).split(" ");
    if (verb === "open") return phase && /^\d+$/.test(phase) ? opened(Number(phase)) : openings.shift();
    if (verb === "certify") return { certified };
    if (verb === "drop") return { change: CHANGE, putAway: [] };

    return Number(phase) === refused ? { phase: refused, commit: `c${phase}`, ...(pending.length > 1 ? pending.shift() : pending[0]) as object } : { state: "merged", phase: Number(phase), commit: `c${phase}` };
  });

  const steps = calls.filter(({ agentType }) => agentType === "factory-step");
  const builders = calls.filter(({ agentType }) => agentType !== "factory-step");

  return {
    result: result as { state: string; phase?: number; reason?: string; built: { phase: number }[] }, steps, builders, together,
    commands: steps.map(({ prompt }) => prompt.slice(COMMAND.length)),
    ofPhaseTwo: builders.filter(({ prompt }) => prompt.split("\n")[1] === "2"),
  };
}

export const DROP = `stage drop ${CHANGE} --raise 2 --json`;
