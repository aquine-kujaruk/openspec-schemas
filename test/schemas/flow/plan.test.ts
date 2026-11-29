import "./plan-instruction.ts";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { schema } from "../../../factory/plant.ts";
import { planInstruction } from "../../../schemas/spec-plan/schema.ts";

async function sagaPlanningInstruction(): Promise<string> {
  const { definition } = await schema.loadSchema("clean-cli");
  const plan = definition.artifacts.find(({ id }) => id === "plan");
  const instruction = plan?.instruction ?? "";
  const start = instruction.indexOf("When a backend change adds or changes a saga");

  expect(start).toBeGreaterThanOrEqual(0);
  return instruction.slice(start).split("\n\n")[0]!;
}

describe("Rule: A backend change draws its sagas in Mermaid while planning", () => {
  it("a change that `adds a saga` draws `a Mermaid flowchart` and asks `1` question(s) about the engine", async () => {
    const instruction = await sagaPlanningInstruction();

    expect(instruction).toContain("the affected sequence in Mermaid");
    expect(instruction).toContain("flowchart` for the happy path and dashed error edges, with a table of compensations beside it");
    expect(instruction).toContain("The first saga of a product opens a question naming the proposed saga engine.");
  });

  it("a change that `changes a saga's compensation` draws `a Mermaid flowchart of that part` and asks `0` question(s) about the engine", async () => {
    const instruction = await sagaPlanningInstruction();

    expect(instruction).toContain("adds or changes a saga, draw the affected sequence in Mermaid");
    expect(instruction).toContain("flowchart");
    expect(instruction).toContain("Later changes use the engine the project already chose.");
  });

  it("a change that `changes no saga` draws `nothing` and asks `0` question(s) about the engine", async () => {
    const instruction = await sagaPlanningInstruction();

    expect(instruction).toMatch(/^When a backend change adds or changes a saga,/);
    expect(instruction.match(/opens a question/g)).toHaveLength(1);
    expect(instruction).toContain("The first saga of a product opens a question");
  });
});

describe("Rule: Planning stands on what is consolidated, and the archive is history", () => {
  const skill = readFileSync(new URL("../../../schemas/shared/phases/plan/SKILL.md", import.meta.url), "utf8");
  const guidance = [skill, planInstruction()];

  it("planning with `a consolidated decision and an older archived change that disagrees` takes `the consolidated decision` as the rule", () => {
    for (const text of guidance) {
      expect(text).toContain("Take as reference only what stands: the consolidated specs under `openspec/specs` the intention touches, and the decisions and procedures under `openspec/adr` and `openspec/runbooks`.");
      expect(text).toContain("When the topic is consolidated, the consolidated artifact governs");
    }
  });

  it("planning with `two archived changes that disagree, neither consolidated` takes `the newer archived change, cited as context` as the rule", () => {
    for (const text of guidance) {
      expect(text).toContain("Read archived changes under `openspec/changes/archive` only for context");
      expect(text).toContain("Never cite an archived change as the rule a change follows.");
      expect(text).toContain("When two archived changes disagree on something that was never consolidated, the newer one wins, because it was written knowing the older; cite it as context.");
      expect(text).toContain("Archived changes are immutable. The write guard refuses every write to the archive.");
    }
  });

  it("planning with `a consolidated decision the intention contradicts` takes `a block that modifies the consolidated one` as the rule", () => {
    for (const text of guidance) {
      expect(text).toContain("When the topic is consolidated, the consolidated artifact governs, and a change that disagrees with it must modify it.");
    }
  });
});
