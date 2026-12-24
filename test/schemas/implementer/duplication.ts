import { describe, expect, it } from "vitest";
import { checkStructuralClones } from "../support/structural-clone-fixture.ts";
import { fileWithClones, projectWithNodeAndWebProducts, wholeProductChecksRun } from "./e2e-attribution.ts";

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

  // An end-to-end test is left out wherever it is; the fixture those tests share counts.
  const endToEndFiles = [
    { platform: "node", product: "api", file: "apps/api/src/orders/test/e2e/create-order.e2e.ts", result: "kept" },
    { platform: "node", product: "api", file: "apps/api/src/shared/test/e2e/http.fixture.ts", result: "broken" },
    { platform: "web", product: "web", file: "apps/web/src/desk/test/e2e/morning.e2e.ts", result: "kept" },
    { platform: "web", product: "web", file: "apps/web/src/shared/test/e2e/journey.fixture.ts", result: "broken" },
  ];

  for (const { platform, product, file, result } of endToEndFiles) {
    it(`clones in \`${file}\` of the \`${platform}\` product make \`duplication-below-threshold\` \`${result}\``, () => {
      const root = projectWithNodeAndWebProducts();
      fileWithClones(root, file);

      const checks = wholeProductChecksRun(root, product);

      expect(checks.output).toContain("duplication-below-threshold (whole product)");
      expect(checks.output.includes("exceeds threshold (2.0%)"), checks.output).toBe(result === "broken");
    }, 120_000);
  }
});
