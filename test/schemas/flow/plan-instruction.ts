import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { schema } from "../../../factory/plant.ts";

const SCHEMAS = ["clean-cli", "clean-lambda", "clean-react", "spec-plan"];

async function planInstructionOf(name: string): Promise<string> {
  const { definition } = await schema.loadSchema(name);
  return definition.artifacts.find(({ id }) => id === "plan")?.instruction ?? "";
}

describe("Rule: A plan lists one task per step a verifier checks", () => {
  it("the plan instruction teaches small tasks", async () => {
    for (const name of SCHEMAS) {
      const instruction = await planInstructionOf(name);

      // it says to write one task per file, object or command, naming it in backticks
      expect(instruction, name).toContain("Write one task per file, object or command the phase changes.");
      expect(instruction, name).toContain("Each task names in backticks the one thing it changes and says what is true once it is done");
      expect(instruction, name).toContain("the last task of a phase names in backticks the command that verifies it");

      // it shows a broad task split into checkable tasks
      expect(instruction, name).toContain("Model Plant, Line and WorkOrder\" is too broad");
      for (const entity of ["`PlantEntity` in `…/plant.entity.ts`", "`LineEntity` in `…/line.entity.ts`", "`WorkOrderEntity` in `…/work-order.entity.ts`"])
        expect(instruction, name).toContain(entity);
    }
  });
});

describe("Rule: A decision better seen than read is decided on its spike", () => {
  it("the plan instruction and the plan skill teach decision spikes", async () => {
    const skill = readFileSync("schemas/shared/phases/plan/SKILL.md", "utf8");

    for (const name of SCHEMAS) {
      const instruction = await planInstructionOf(name);

      // any schema, HTML by default, the other media as the exception
      expect(instruction, name).toContain("is decided on its spike, in any schema");
      expect(instruction, name).toContain("a self-contained HTML page by default, or an image, an audio or a video when a page cannot show the decision");
      // made while the question is open, shown where the person decides, named on the decision
      expect(instruction, name).toContain("Make it while the question is open, never after the decision is taken.");
      expect(instruction, name).toContain("on the design session's page or linked beside the question");
      expect(instruction, name).toContain("@spike:spikes/<file> @by:person");
    }

    expect(skill).toContain("is decided on its spike");
    expect(skill).toContain("Never write a spike after the decision it shows.");
    expect(skill).toContain("@spike:spikes/<file> @by:person");
  });
});
