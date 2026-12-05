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
 * A project with a node product `api` and a web product `web`, and a root end-to-end test that repeats the same
 * steps in four functions, so its clone groups push the duplication of any product that reads it over the threshold.
 */
const projectWithNodeAndWebProducts = () => {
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

const rootEndToEndTestWithClones = (root: string) =>
  write(
    root,
    "test/e2e/desk/repeated.e2e.ts",
    [
      journey("firstJourney", "subtotal", "selected"),
      journey("secondJourney", "balance", "retained"),
      journey("thirdJourney", "amount", "kept"),
      journey("fourthJourney", "sum", "chosen"),
    ].join(""),
  );

const wholeProductChecksRun = (root: string, product: string) =>
  self(root, ["line", "check", "--whole", "--product", product]);

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

/** Spec: `implementer`, "End-to-end tests count only in the products that run them". */
describe("Rule: End-to-end tests count only in the products that run them", () => {
  const examples = [
    { platform: "node", product: "api", result: "kept" },
    { platform: "web", product: "web", result: "broken" },
  ];

  for (const { platform, product, result } of examples) {
    it(`clones in a root end-to-end test make \`duplication-below-threshold\` of the \`${platform}\` product \`${result}\``, () => {
      const root = projectWithNodeAndWebProducts();
      rootEndToEndTestWithClones(root);

      const checks = wholeProductChecksRun(root, product);

      expect(checks.output).toContain("duplication-below-threshold (whole product)");
      expect(checks.output.includes("exceeds threshold (2.0%)")).toBe(result === "broken");
      expect(checks.status === 0).toBe(result === "kept");
    }, 120_000);
  }
});
