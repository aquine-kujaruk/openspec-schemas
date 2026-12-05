import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("Rule: The implementer declares what a phase waits on before it yields", () => {
  const skill = readFileSync(new URL("../../../schemas/shared/phases/implement/SKILL.md", import.meta.url), "utf8");

  it("the implement skill tells the agent to run `pnpm exec factory stage wait <change> --on helper` when `a helper builds the phase`", () => {
    expect(skill).toContain("When you end a turn because a helper is building the phase, first run `pnpm exec factory stage wait <change> --on helper`.");
    expect(skill).toContain("The wait ends by itself when a helper finishes with the checks passing");
  });

  it("the implement skill tells the agent to run `pnpm exec factory stage wait <change> --on person` when `the next task is one only the person takes`", () => {
    expect(skill).toContain("ask them for it, then run `pnpm exec factory stage wait <change> --on person` before you end the turn.");
    expect(skill).toContain("it still reports a failing check");
    expect(skill).toContain("when the person's task is ticked");
  });
});
