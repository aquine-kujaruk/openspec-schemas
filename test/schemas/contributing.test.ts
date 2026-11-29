import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("working on the factory repository", () => {
  it("sets up the installed release after cloning and uses the schema that fits the change", () => {
    const contributing = readFileSync(new URL("../../CONTRIBUTING.md", import.meta.url), "utf8");

    expect(contributing).toMatch(/After cloning,[^\n]*`pnpm install`[^\n]*`pnpm exec factory equipment inspect --fix`/);
    expect(contributing).not.toContain("The repository's own changes are opened with `spec-plan`");
  });

  it("checks installed hooks in the implement skill for every repository", () => {
    const skill = readFileSync(new URL("../../schemas/shared/phases/implement/SKILL.md", import.meta.url), "utf8");

    expect(skill).toContain("Check installed hooks with `pnpm exec factory equipment inspect`.");
    expect(skill).not.toContain("the factory source repository");
  });
});
