import { describe, expect, it } from "vitest";
import { changeOfFivePhases } from "../support/floor-commands.ts";

describe("factory stage start", () => {
  it("starts the phase of the number, and says which others may start", async () => {
    const { name, run } = await changeOfFivePhases();
    const { status, output } = run("stage", "start", name, "2");

    expect(status, output).toBe(0);
    expect(output).toContain("Phase 2: Part 2");
    expect(output).toContain("may start now, each in a worktree of its own: phase 1, phase 4");
  });

  it.each([
    { said: "waits for others", number: "3", closed: [], reason: "phase 3 of check-order waits for phase 1, phase 2" },
    { said: "is closed", number: "1", closed: [1], reason: "phase 1 is closed" },
    { said: "the plan lacks", number: "9", closed: [], reason: "the plan has no phase 9" },
  ])("refuses a phase that $said", async ({ number, closed, reason }) => {
    const { name, run } = await changeOfFivePhases({ closed });
    const { status, output } = run("stage", "start", name, number);

    expect(status).toBe(1);
    expect(output).toContain(reason);
  });

  it("starts the first phase that may start when no number is given", async () => {
    const { name, run } = await changeOfFivePhases({ closed: [1] });
    const { status, output } = run("stage", "start", name);

    expect(status, output).toBe(0);
    expect(output).toContain("Phase 2: Part 2");
  });
});
