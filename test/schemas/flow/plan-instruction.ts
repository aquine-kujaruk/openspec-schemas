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
      expect(instruction, name).toContain("Write one task per file, object, setting or command.");
      // the phase reads as one piece, with each task where its step belongs, for a possibly smaller implementer
      expect(instruction, name).toContain("it reads as one piece");
      expect(instruction, name).toContain("which may be a smaller model than you");
      expect(instruction, name).toContain("Say in plain words which tasks go in series and which may go in parallel.");
      expect(instruction, name).toContain("Each task names in backticks the one thing it changes and says what is true once it is done.");
      expect(instruction, name).toContain("The last task of a phase names in backticks the command that verifies it.");

      // it shows a broad task split into checkable tasks
      expect(instruction, name).toContain("Model Plant, Line and WorkOrder\" is too broad");
      for (const entity of ["`PlantEntity` in `…/plant.entity.ts`", "`LineEntity` in `…/line.entity.ts`", "`WorkOrderEntity` in `…/work-order.entity.ts`"])
        expect(instruction, name).toContain(entity);
    }
  });
});

describe("Rule: A decision better seen than read is decided on its spike", () => {
  const skill = readFileSync("schemas/shared/phases/plan/SKILL.md", "utf8");

  async function teaches(...phrases: string[]): Promise<void> {
    for (const name of SCHEMAS) {
      const instruction = await planInstructionOf(name);

      expect(instruction, name).toContain("is decided on its spike, in any schema");
      expect(instruction, name).toContain("Make it while the question is open, never after the decision is taken.");
      expect(instruction, name).toContain("on the design session's page or linked beside the question");
      for (const phrase of phrases) expect(instruction, name).toContain(phrase);
    }

    expect(skill).toContain("is decided on its spike");
    expect(skill).toContain("Never write a spike after the decision it shows.");
  }

  it("deciding `the sound the product plays on success` shows `spikes/success.mp3` and records it `with @spike:spikes/success.mp3 @by:person`", async () => {
    await teaches("or an image, an audio or a video when a page cannot show the decision", "@spike:spikes/<file> @by:person");
  });

  it("deciding `the layout of the order status diagram` shows `spikes/status.html` and records it `with @spike:spikes/status.html @by:person`", async () => {
    await teaches("a self-contained HTML page by default", "@spike:spikes/<file> @by:person");
  });

  it("deciding `how many times an import is retried` shows `no spike` and records it `as text @by:person`", async () => {
    await teaches("A decision better seen or heard than read");
    expect(skill).toContain("A decision better seen or heard than read");
  });
});
