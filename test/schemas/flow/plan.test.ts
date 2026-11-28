import { describe, expect, it } from "vitest";
import { schema } from "../../../factory/plant.ts";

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
