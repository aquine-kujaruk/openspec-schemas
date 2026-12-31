import { describe, expect, it } from "vitest";
import { build, BUILT, CHANGE, DROP, opened, STALE } from "../support/implement-workflow.ts";

/** What the workflow does beside the scenarios of its spec, which `implement.test.ts` proves. */
describe("The saved workflow factory-implement", () => {
  it("stops when a step gives no answer", async () => {
    expect((await build({ rounds: [] })).result).toMatchObject({ state: "stopped", reason: "stage open gave no answer" });
  });

  it("gives a builder three lines, and each step one command with the schema of its answer", async () => {
    const { builders, steps } = await build({ rounds: [opened(1), BUILT] });

    expect(builders.map(({ prompt, schema }) => ({ prompt, schema }))).toEqual([{ prompt: `${CHANGE}\n1\n/home/ana/${CHANGE}--1`, schema: undefined }]);
    expect(steps.every(({ prompt, schema }) => prompt.startsWith("pnpm exec factory ") && !prompt.includes("\n") && schema !== undefined)).toBe(true);
  });

  it("drops the change raising the phase whose merge is refused, with no second builder", async () => {
    const { result, ofPhaseTwo, commands } = await build({ rounds: [opened(1, 2), BUILT], merges: [{ state: "refused", findings: ["src/order.ts is not committed"] }] });

    expect(ofPhaseTwo).toHaveLength(1);
    expect(commands.at(-1)).toBe(DROP);
    expect(result).toMatchObject({ state: "stopped", phase: 2, built: [{ phase: 1 }] });
    expect(result.reason).toContain("src/order.ts is not committed");
  });

  it("gives the models of its order also when it opens one phase again", async () => {
    const { commands } = await build({ rounds: [STALE, BUILT], models: { 2: "haiku" } });

    expect(commands).toContain(`stage open ${CHANGE} 2 --models 2=haiku --json`);
  });
});
