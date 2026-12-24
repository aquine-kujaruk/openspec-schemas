import { rmSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { ProcessAdapter } from "../../../factory/shared/infrastructure/adapters/process.adapter.ts";
import { linkTypeTooling, scratchProject, write } from "../support/factory-fixtures.ts";

const { self } = new ProcessAdapter();

const roots: string[] = [];

/** A function of an end-to-end test: the same 12 lines of steps, with names of its own. */
const journey = (name: string, left: string, right: string) => `
export function ${name}(totals: number[], limit: number) {
  let ${left} = 0;
  const ${right}: number[] = [];
  for (const total of totals) {
    const adjusted = total + ${name.length};
    if (adjusted > limit) {
      ${right}.push(adjusted);
      ${left} += adjusted;
    }
  }
  return { ${left}, ${right} };
}
`;

/**
 * A project with a node product `api` and a web product `web`, where the tests below write the end-to-end files.
 */
export const projectWithNodeAndWebProducts = () => {
  const root = scratchProject("e2e-attribution-");
  roots.push(root);
  linkTypeTooling(root, { vite: true });
  write(
    root,
    "factory.config.ts",
    `export default ${JSON.stringify({
      products: {
        api: { root: "apps/api", schema: "clean-backend", transports: ["cli"] },
        web: { root: "apps/web", schema: "clean-react" },
      },
    })};\n`,
  );
  write(root, "apps/api/src/main.ts", "export const main = () => 1;\n");
  write(root, "apps/web/src/main.ts", "export const main = () => 2;\n");

  return root;
};

/** Its four functions repeat the same steps, so its clone groups push any product that counts it over the threshold. */
export const fileWithClones = (root: string, file: string) =>
  write(
    root,
    file,
    [
      journey("firstJourney", "subtotal", "selected"),
      journey("secondJourney", "balance", "retained"),
      journey("thirdJourney", "amount", "kept"),
      journey("fourthJourney", "sum", "chosen"),
    ].join(""),
  );

const webEndToEndTestWithClones = (root: string) => fileWithClones(root, "apps/web/test/e2e/desk/repeated.e2e.ts");

/** A helper beside the tests: not a test, so the web product counts it. */
const webEndToEndHelperWithClones = (root: string) => fileWithClones(root, "apps/web/test/e2e/desk/repeated.ts");

export const wholeProductChecksRun = (root: string, product: string) =>
  self(root, ["line", "check", "--whole", "--product", product]);

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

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
  roots.push(root);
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
