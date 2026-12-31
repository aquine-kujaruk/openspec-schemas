import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { runWorkflow, type WorkflowCall } from "../support/workflow-double.ts";

const script = readFileSync(new URL("../../../schemas/shared/workflows/implement.workflow.js", import.meta.url), "utf8");
const CHANGE = "add-orders";
const COMMAND = "pnpm exec factory ";

const checkoutOf = (phase: number, model?: string) => ({
  phase, title: `Phase ${phase}`, agentType: "factory-app-domain", checkout: `/home/ana/${CHANGE}--${phase}`, branch: `${CHANGE}--${phase}`, repair: false, ...(model ? { model } : {}),
});

const opened = (...phases: number[]) => ({ state: "opened", change: CHANGE, open: phases.map((phase) => checkoutOf(phase)), waiting: [] });
const BUILT = { state: "built", change: CHANGE };
const NOT_CLOSED = { state: "not closed", findings: ["not done: write the order"] };
const NOT_CERTIFIED = { state: "not certified", findings: ["app-domain of orders is stale"] };
const STALE = { state: "not certified", change: CHANGE, lacking: [{ phase: 2, zones: ["app-domain of orders fails"] }] };

type Given = {
  /** What each round of `stage open` answers; an order to open one phase alone answers that phase. */
  rounds: unknown[];
  /** What each merge of phase 2 answers, the last one from then on. */
  merges?: unknown[];
  certified?: boolean;
  models?: Record<string, string>;
};

/** The workflow over a change whose phases, but the second, are merged at once. */
async function build({ rounds, merges = [{ state: "merged" }], certified = false, models }: Given) {
  const openings = [...rounds];
  const pending = [...merges];

  const { result, calls, together } = await runWorkflow(script, { change: CHANGE, ...(models ? { models } : {}) }, ({ prompt, agentType }) => {
    if (agentType !== "factory-step") return "done";
    const [, verb, , phase] = prompt.slice(COMMAND.length).split(" ");
    if (verb === "open") return phase && /^\d+$/.test(phase) ? opened(Number(phase)) : openings.shift();
    if (verb === "certify") return { certified };
    if (verb === "drop") return { change: CHANGE, putAway: [] };

    return phase === "2" ? { phase: 2, commit: "c2", ...(pending.length > 1 ? pending.shift() : pending[0]) as object } : { state: "merged", phase: Number(phase), commit: `c${phase}` };
  });

  const steps = calls.filter(({ agentType }) => agentType === "factory-step");
  const builders = calls.filter(({ agentType }) => agentType !== "factory-step");

  return {
    result: result as { state: string; phase?: number; reason?: string; built: { phase: number }[] }, steps, builders, together,
    commands: steps.map(({ prompt }) => prompt.slice(COMMAND.length)),
    ofPhaseTwo: builders.filter(({ prompt }) => prompt.split("\n")[1] === "2"),
  };
}

const DROP = `stage drop ${CHANGE} --raise 2 --json`;

describe("Rule: The saved workflow walks what the factory opens", () => {
  it("starts what each round opens at the same time, and answers `built, with six merges`", async () => {
    const { result, builders, together, commands } = await build({ rounds: [opened(0), opened(1, 2, 3), opened(4), opened(5), BUILT] });

    expect(together).toEqual([1, 3, 1, 1]);
    expect(builders).toHaveLength(6);
    expect(result).toEqual({ state: "built", change: CHANGE, built: [0, 1, 2, 3, 4, 5].map((phase) => ({ phase, title: `Phase ${phase}`, commit: `c${phase}` })) });
    expect(commands.filter((command) => command.startsWith("stage merge"))).toHaveLength(6);
  });

  it("starts nothing for a change that is built, as in a second run after the last merge", async () => {
    const { result, builders, commands } = await build({ rounds: [BUILT] });

    expect(result).toEqual({ state: "built", change: CHANGE, built: [] });
    expect(builders).toEqual([]);
    expect(commands).toEqual([`stage open ${CHANGE} --json`]);
  });

  it("answers `stopped, with the finding` to a change that is refused", async () => {
    const { result, builders } = await build({ rounds: [{ state: "refused", findings: ["the plan is not approved"] }] });

    expect(result).toEqual({ state: "stopped", change: CHANGE, reason: "the plan is not approved", built: [] });
    expect(builders).toEqual([]);
  });

  it("stops when a step gives no answer", async () => {
    expect((await build({ rounds: [] })).result).toMatchObject({ state: "stopped", reason: "stage open gave no answer" });
  });

  it("gives a builder three lines, and each step one command with the schema of its answer", async () => {
    const { builders, steps } = await build({ rounds: [opened(1), BUILT] });

    expect(builders.map(({ prompt, schema }) => ({ prompt, schema }))).toEqual([{ prompt: `${CHANGE}\n1\n/home/ana/${CHANGE}--1`, schema: undefined }]);
    expect(steps.every(({ prompt, schema }) => prompt.startsWith(COMMAND) && !prompt.includes("\n") && schema !== undefined)).toBe(true);
  });
});

describe("Rule: The workflow sends a refused phase back, and stops when it cannot be closed", () => {
  it.each([
    ["not closed", NOT_CLOSED, "not done: write the order"],
    ["not certified", NOT_CERTIFIED, "app-domain of orders is stale"],
  ])("starts a second builder with what a first merge that answers %s lacked, and is built", async (_state, refused, finding) => {
    const { result, ofPhaseTwo } = await build({ rounds: [opened(1, 2), BUILT], merges: [refused, { state: "merged" }] });

    expect(ofPhaseTwo.map(({ prompt }) => prompt.includes(finding))).toEqual([false, true]);
    expect(new Set(ofPhaseTwo.map(({ prompt }) => prompt.split("\n")[2]))).toEqual(new Set([`/home/ana/${CHANGE}--2`]));
    expect(result.state).toBe("built");
  });

  it.each([
    { said: "two merges that answer not closed", merge: NOT_CLOSED, builders: 2 },
    { said: "a merge that answers conflict", merge: { state: "conflict", findings: ["src/order.ts"] }, builders: 1 },
    { said: "a merge that is refused", merge: { state: "refused", findings: ["src/order.ts is not committed"] }, builders: 1 },
  ])("drops the change raising phase 2 after $said", async ({ merge, builders }) => {
    const { result, ofPhaseTwo, commands } = await build({ rounds: [opened(1, 2), BUILT], merges: [merge] });

    expect(ofPhaseTwo).toHaveLength(builders);
    expect(commands.at(-1)).toBe(DROP);
    expect(result).toMatchObject({ state: "stopped", phase: 2, built: [{ phase: 1 }] });
    expect(result.reason).toContain(merge.findings[0]);
  });

  it("starts no builder for a zone a step certifies again", async () => {
    const { result, builders, commands } = await build({ rounds: [STALE, BUILT], certified: true });

    expect(commands).toEqual([`stage open ${CHANGE} --json`, `stage certify ${CHANGE} 2 --json`, `stage open ${CHANGE} --json`]);
    expect(builders).toEqual([]);
    expect(result.state).toBe("built");
  });

  it("opens again a phase whose zone fails, with one builder that gets the findings", async () => {
    const { result, ofPhaseTwo, commands } = await build({ rounds: [STALE, BUILT] });

    expect(commands).toContain(`stage open ${CHANGE} 2 --json`);
    expect(ofPhaseTwo.map(({ prompt }) => prompt.includes("app-domain of orders fails"))).toEqual([true]);
    expect(result.state).toBe("built");
  });

  it("stops at phase 2 when a zone still fails after two repairs", async () => {
    const { result, ofPhaseTwo, commands } = await build({ rounds: [STALE, STALE, STALE] });

    expect(ofPhaseTwo).toHaveLength(2);
    expect(commands.at(-1)).toBe(DROP);
    expect(result).toMatchObject({ state: "stopped", phase: 2, reason: "its checks still fail" });
  });
});

describe("Rule: The workflow passes on the models its order names", () => {
  const namesNoModel = (call: WorkflowCall | undefined) => call !== undefined && !("model" in call);

  it("names no model in any call when none is ordered", async () => {
    const { steps, builders, commands } = await build({ rounds: [opened(1), BUILT] });

    expect(commands[0]).toBe(`stage open ${CHANGE} --json`);
    expect([...steps, ...builders].every(namesNoModel)).toBe(true);
  });

  it.each<{ models: Record<string, string>; entries: string; step?: string }>([
    { models: { default: "sonnet" }, entries: "default=sonnet" },
    { models: { default: "sonnet", step: "haiku" }, entries: "default=sonnet,step=haiku", step: "haiku" },
  ])("asks for $entries, and starts the builder on what its checkout answers", async ({ models, entries, step }) => {
    const { steps, builders, commands } = await build({ rounds: [{ ...opened(), open: [checkoutOf(1, "sonnet")] }, BUILT], models });

    expect(commands[0]).toBe(`stage open ${CHANGE} --models ${entries} --json`);
    expect(builders.map(({ model }) => model)).toEqual(["sonnet"]);
    expect(new Set(steps.map(({ model }) => model))).toEqual(new Set([step]));
  });

  it("gives them also when it opens one phase again", async () => {
    const { commands } = await build({ rounds: [STALE, BUILT], models: { 2: "haiku" } });

    expect(commands).toContain(`stage open ${CHANGE} 2 --models 2=haiku --json`);
  });
});
