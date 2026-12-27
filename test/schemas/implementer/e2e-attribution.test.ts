import { rmSync } from "node:fs";
import { describe, expect, it, onTestFinished } from "vitest";
import { linkTypeTooling, scratchProject, write } from "../support/factory-fixtures.ts";
import { fileWithClones, projectWithNodeAndWebProducts, wholeProductChecksRun } from "../support/structural-clone-fixture.ts";

const webEndToEndTestWithClones = (root: string) => fileWithClones(root, "apps/web/test/e2e/desk/repeated.e2e.ts");

/** A helper beside the tests: not a test, so the web product counts it. */
const webEndToEndHelperWithClones = (root: string) => fileWithClones(root, "apps/web/test/e2e/desk/repeated.ts");

/** Spec: `implementer`, "The end-to-end tests of a web product count only in its own checks". */
describe("Rule: The end-to-end tests of a web product count only in its own checks", () => {
  const examples = [
    { platform: "node", product: "api", result: "kept" },
    { platform: "web", product: "web", result: "kept" },
  ];

  for (const { platform, product, result } of examples) {
    it(`clones in an end-to-end test of the web product make \`duplication-below-threshold\` of the \`${platform}\` product \`${result}\``, () => {
      const root = projectWithNodeAndWebProducts();
      webEndToEndTestWithClones(root);

      const checks = wholeProductChecksRun(root, product);

      expect(checks.output).toContain("duplication-below-threshold (whole product)");
      expect(checks.output.includes("exceeds threshold (2.0%)")).toBe(result === "broken");
      expect(checks.status === 0).toBe(result === "kept");
    }, 120_000);
  }

  const helperExamples = [
    { platform: "node", product: "api", result: "kept" },
    { platform: "web", product: "web", result: "broken" },
  ];

  for (const { platform, product, result } of helperExamples) {
    it(`clones in a helper of the end-to-end tests of the web product make \`duplication-below-threshold\` of the \`${platform}\` product \`${result}\``, () => {
      const root = projectWithNodeAndWebProducts();
      webEndToEndHelperWithClones(root);

      const checks = wholeProductChecksRun(root, product);

      expect(checks.output).toContain("duplication-below-threshold (whole product)");
      expect(checks.output.includes("exceeds threshold (2.0%)")).toBe(result === "broken");
      expect(checks.status === 0).toBe(result === "kept");
    }, 120_000);
  }

  it.each([
    ["apps/web/test/e2e/desk/morning.e2e.ts", "no"],
    ["apps/web/e2e.config.ts", "no"],
    ["apps/web/test/e2e/forgotten.ts", "yes"],
    ["test/e2e/desk/morning.e2e.ts", "yes"],
  ])("`no-unused-files` of the web product at `apps/web` reports `%s` as `%s`", (path, reported) => {
    const root = projectWithNodeAndWebProducts();
    write(root, path, "export default {};\n");

    const checks = wholeProductChecksRun(root, "web");

    expect(checks.output).toContain("no-unused-files (whole product)");
    expect(checks.output.includes(path)).toBe(reported === "yes");
    expect(checks.status === 0).toBe(reported === "no");
  }, 120_000);
});

/** A project whose web product has module packages, with a journey of `desk` that imports a fixture of `shared`. */
const packagedWebProductWithJourney = () => {
  const root = scratchProject("e2e-in-module-");
  onTestFinished(() => rmSync(root, { recursive: true, force: true }));
  linkTypeTooling(root, { vite: true });
  write(
    root,
    "factory.config.ts",
    `export default ${JSON.stringify({
      products: { web: { root: "apps/web", schema: "clean-react", modulePackages: true } },
    })};\n`,
  );
  write(root, "apps/web/src/main.ts", "export const main = () => 2;\n");
  write(root, "apps/web/src/shared/test/e2e/journey.fixture.ts", "export const open = () => 1;\n");
  write(
    root,
    "apps/web/src/desk/test/e2e/morning.e2e.ts",
    'import { open } from "../../../shared/test/e2e/journey.fixture.ts";\n\nexport default open();\n',
  );

  return root;
};

/** The lines `no-unused-files` prints, up to the next check. */
const unusedFilesLines = (output: string): string => {
  const from = output.indexOf("no-unused-files (whole product)");

  return from === -1 ? "" : output.slice(from, output.indexOf("\n▶", from + 1) >>> 0);
};

/** Spec: `implementer`, "With module packages the end-to-end tests of a module are reached from its folder". */
describe("Rule: With module packages the end-to-end tests of a module are reached from its folder", () => {
  it.each([
    ["apps/web/src/desk/test/e2e/morning.e2e.ts", "no"],
    ["apps/web/src/shared/test/e2e/journey.fixture.ts", "no"],
    ["apps/web/src/desk/test/e2e/forgotten.fixture.ts", "yes"],
    ["apps/web/test/e2e/desk/evening.e2e.ts", "yes"],
  ])("`no-unused-files` of the web product with module packages at `apps/web` reports `%s` as `%s`", (path, reported) => {
    const root = packagedWebProductWithJourney();
    if (reported === "yes") write(root, path, "export default {};\n");

    const checks = wholeProductChecksRun(root, "web");
    const lines = unusedFilesLines(checks.output);

    expect(lines, checks.output).toContain("no-unused-files (whole product)");
    expect(lines.includes(path), lines).toBe(reported === "yes");
  }, 120_000);
});
