import { describe, expect, it } from "vitest";
import { checkStructuralClones } from "../support/structural-clone-fixture.ts";

describe("Rule: Duplication counts code with the same shape", () => {
  const examples = [
    { duplication: "two controllers repeat the same 12-line wiring with different names", result: "broken", status: 1 },
    { duplication: "nothing is repeated", result: "kept", status: 0 },
  ];

  for (const { duplication, result, status } of examples) {
    it(`\`${duplication}\` makes \`duplication-below-threshold\` \`${result}\``, () => {
      const duplicated = result === "broken";
      const check = checkStructuralClones(duplicated);
      expect(check.status, check.output).toBe(status);
      expect(check.output).toContain("duplication-below-threshold (whole product)");
      expect(check.output.includes("exceeds threshold (2.0%)")).toBe(duplicated);
    });
  }
});
