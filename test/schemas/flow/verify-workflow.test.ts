import { describe, expect, it } from "vitest";
import { askedOf, CHANGE, INSPECT, judgedBy, verify } from "../support/verify-workflow.ts";

const CHECK = `work-order inspect ${CHANGE} --check --json`;

/** What the workflow does beside the scenarios of its spec, which `implement.test.ts` proves. */
describe("The saved workflow factory-verify", () => {
  it("asks each family once when nothing is found, and returns the verdict", async () => {
    const { result, finders, refuters, commands, printed } = await verify({ checkpoints: { "code-follows-plan": { families: { "spec-gap": { opens: [3, 0] }, interleaving: { opens: [16, 0] } } } } });

    expect(askedOf(finders)).toEqual(["spec-gap 1", "interleaving 1"]);
    expect(refuters).toEqual([]);
    expect(result).toBe(printed.at(-1));
    expect(result).toMatchObject({ verdict: "verified" });
    expect(commands.filter((command) => command.startsWith("work-order"))).toEqual([INSPECT, CHECK, INSPECT]);
  });

  it("briefs no checkpoint that waits for one that does not hold", async () => {
    const { result, walkers, commands } = await verify({
      checkpoints: { audit: { kind: "audit", warnings: 1 }, walk: { kind: "walk", waitsFor: "audit", families: { "walk-step": { opens: [6, 0] } } } }, judge: () => "stands",
    });

    expect(walkers).toEqual([]);
    expect(commands).toEqual([INSPECT, INSPECT]);
    expect(result).toMatchObject({ verdict: "not verified" });
  });

  it("asks a family again until a pass raises nothing, and leaves the others alone", async () => {
    const { finders, refuters, result } = await verify({ checkpoints: { "code-follows-plan": { families: { "spec-gap": { opens: [3, 0] }, interleaving: { opens: [16, 16, 16, 0], raises: [2, 1, 0] } } } } });

    expect(askedOf(finders).toSorted()).toEqual(["interleaving 1", "interleaving 1", "interleaving 1", "spec-gap 1"]);
    expect(refuters).toHaveLength(1);
    expect(result).toMatchObject({ verdict: "verified" });
  });

  it("asks again for the cells a finder left open, one finder per part", async () => {
    const { finders, together } = await verify({ checkpoints: { "tests-prove-plan": { families: { "hollow-test": { opens: [180, 63, 5, 0] } } } } });

    expect(askedOf(finders)).toEqual(["hollow-test 1", "hollow-test 2", "hollow-test 3", "hollow-test 1", "hollow-test 2", "hollow-test 1"]);
    expect(together).toEqual([1, 1, 3, 2, 1, 0]);
  });

  it("stops, saying what stayed open, when a round moves nothing", async () => {
    const { result, finders, refuters, printed } = await verify({
      checkpoints: { "code-follows-plan": { families: { "spec-gap": { opens: [3] } } }, audit: { kind: "audit", warnings: 1 } }, judge: () => undefined,
    });

    expect(finders).toHaveLength(1);
    expect(refuters).toHaveLength(1);
    expect(result).toEqual({
      state: "stopped", change: CHANGE, reason: "a round moved nothing", verdict: printed.at(-1),
      left: [{ checkpoint: "code-follows-plan", open: 3, unjudged: [] }, { checkpoint: "audit", open: 0, unjudged: ["audit-1"] }],
    });
  });

  it("asks a family eight times at most before it asks for the verdict again", async () => {
    const opens = Array.from({ length: 10 }, (_item, index) => 10 - index);
    const { calls, finders, result } = await verify({ checkpoints: { "code-follows-plan": { families: { "spec-gap": { opens: [...opens, 0] } } } } });
    const beforeTheVerdict = calls.slice(0, calls.findIndex(({ prompt }) => prompt.endsWith(CHECK)));

    expect(beforeTheVerdict.filter(({ agentType }) => agentType === "factory-finder")).toHaveLength(8);
    expect(finders).toHaveLength(10);
    expect(result).toMatchObject({ verdict: "verified" });
  });

  it("briefs in a second round only what may run then, and not again what closed as failed", async () => {
    const { commands, result, finders } = await verify({
      checkpoints: {
        "code-follows-plan": { families: { interleaving: { opens: [16, 16, 0], raises: [1, 0] } } },
        "tests-prove-plan": { families: { "hollow-test": { opens: [6, 0] } } },
        walk: { kind: "walk", waitsFor: "tests-prove-plan", families: { "walk-step": { opens: [4, 0] } } },
      },
      judge: () => "stands",
    });

    const briefs = commands.filter((command) => command.startsWith("checkpoint brief")).map((command) => command.split(" ")[3]);

    expect(briefs.slice(briefs.indexOf("walk"))).toEqual(["walk", "walk"]);
    expect(finders).toHaveLength(3);
    expect(result).toMatchObject({ verdict: "not verified", checkpoints: [{ state: "failed" }, { state: "passed" }, { state: "passed" }] });
  });

  it("walks one part after another with one walker at a time", async () => {
    const { walkers, together } = await verify({ checkpoints: { walk: { kind: "walk", families: { "walk-step": { opens: [90, 30, 0] }, "screen-differs": { opens: [2, 0] } } } } });

    expect(askedOf(walkers)).toEqual(["walk-step 1", "walk-step 1", "screen-differs 1"]);
    expect(Math.max(...together)).toBe(1);
  });

  it("leaves open the steps nobody could try, and says why", async () => {
    const blocked = "`pnpm dev` was refused";
    const { result, refuters } = await verify({ checkpoints: { walk: { kind: "walk", families: { "walk-step": { opens: [12], blocked } } } } });

    expect(result).toMatchObject({ state: "stopped", blocked: [blocked], left: [{ checkpoint: "walk", open: 12, unjudged: [] }], verdict: { verdict: "not verified" } });
    expect(refuters).toEqual([]);
  });

  it("judges the warnings of the audit with nothing to brief", async () => {
    const { refuters, commands, result } = await verify({ checkpoints: { audit: { kind: "audit", warnings: 9 } } });

    expect(refuters.map(({ prompt }) => judgedBy(prompt).length)).toEqual([8, 1]);
    expect(refuters[1]!.prompt).toBe([CHANGE, `pnpm exec factory checkpoint brief ${CHANGE} audit --finding audit-9`, `pnpm exec factory checkpoint answer ${CHANGE} audit --from -`].join("\n"));
    expect(commands).toEqual([INSPECT, INSPECT]);
    expect(result).toMatchObject({ verdict: "verified" });
  });

  it.each([
    ["the command gives no verdict", null, "work-order inspect gave no verdict"],
    ["a checkpoint is badly declared", { refused: [{ checkpoint: "scan", fault: "it names no command", repair: "give it `run`" }] }, "scan: it names no command; give it `run`"],
  ])("stops when %s", async (_case, answers, reason) => {
    expect((await verify({ checkpoints: {}, answers })).result).toEqual({ state: "stopped", change: CHANGE, reason });
  });

  it("gives each step one command with the schema of its answer, and a finder three lines", async () => {
    const { steps, finders } = await verify({ checkpoints: { "code-follows-plan": { families: { "spec-gap": { opens: [3, 0] } } } } });

    expect(steps.every(({ prompt, schema }) => /^pnpm exec factory [^\n]+$/.test(prompt) && schema !== undefined)).toBe(true);
    expect(finders.map(({ prompt }) => prompt)).toEqual([[
      CHANGE, `pnpm exec factory checkpoint brief ${CHANGE} code-follows-plan --family spec-gap --part 1`, `pnpm exec factory checkpoint answer ${CHANGE} code-follows-plan --from -`,
    ].join("\n")]);
  });
});
