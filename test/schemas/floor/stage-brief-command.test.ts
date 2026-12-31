import { describe, expect, it } from "vitest";
import { changeOfFivePhases } from "../support/floor-commands.ts";

describe("factory stage brief", () => {
  it("prints the brief of one phase and nothing of the text of the others", async () => {
    const { name, run } = await changeOfFivePhases();
    const { status, output } = run("stage", "brief", name, "2");

    expect(status, output).toBe(0);
    expect(output).toContain("Phase 2: Part 2");
    expect(output).toContain("references/workstreams/infrastructure/SKILL.md");
    expect(output).not.toContain("web/app-domain: write");
  });

  it("gives the brief as data", async () => {
    const { name, run } = await changeOfFivePhases();
    const { status, output } = run("stage", "brief", name, "2", "--json");

    expect(status, output).toBe(0);
    expect(JSON.parse(output)).toMatchObject({ change: name });
  });

  it("refuses a number the plan lacks", async () => {
    const { name, run } = await changeOfFivePhases();
    const { status, output } = run("stage", "brief", name, "9");

    expect(status).toBe(2);
    expect(output).toContain("the plan has no phase 9");
  });
});
