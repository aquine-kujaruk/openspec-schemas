import { describe, expect, it } from "vitest";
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
