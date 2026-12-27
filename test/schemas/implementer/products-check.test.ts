import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import { products } from "../../../factory/plant.ts";
import { write } from "../support/factory-fixtures.ts";

/** Spec: `implementer`, "Checks run over each product alone" and "Each product's specs and acceptance tests live under that product". */
const CLI = fileURLToPath(new URL("../../../factory/main.ts", import.meta.url));

const activeProduct = (name: string) => ({ root: `apps/${name}`, schema: "clean-backend", transports: ["cli"] });

const monorepo = (entries: object = { api: activeProduct("api"), worker: activeProduct("worker") }) => {
  const root = mkdtempSync(join(tmpdir(), "products-check-"));
  write(
    root,
    "factory.config.ts",
    `export default ${JSON.stringify({
      products: entries,
    })};\n`,
  );
  return root;
};

/** A file in the domain of `product` that breaks a rule of its layer: an entity importing the schema package. */
const breakRule = (root: string, product: string) =>
  write(
    root,
    `apps/${product}/src/orders/domain/entities/order.entity.ts`,
    'import { z } from "zod";\nexport const id = z.string();\n',
  );

const check = (root: string, ...args: string[]) =>
  spawnSync(process.execPath, [CLI, "line", "check", "--layer", "domain", ...args], {
    cwd: root,
    encoding: "utf8",
  });

describe("Rule: Checks run over each product alone", () => {
  it.each([{ broken: "api", failing: "api" }, { broken: "worker", failing: "worker" }])(
    "a rule broken in `$broken` fails `$failing`",
    ({ broken, failing }) => {
      const root = monorepo();
      breakRule(root, broken);
      const r = check(root);
      expect(r.status).not.toBe(0);
      expect(r.stdout).toContain(`failing products: ${failing}\n`);
    },
    120_000,
  );

  it("--product runs the check of that product only", () => {
    const root = monorepo();
    breakRule(root, "api");
    expect(check(root, "--product", "worker").status).toBe(0);
    expect(check(root, "--product", "api").status).not.toBe(0);
  }, 120_000);
});

const spec = (name: string, rows: number) => `# ${name} Specification

## Purpose

Scratch capability that doubles a number, to check acceptance generation per product.

## Requirements

### Requirement: A thing is done

The system SHALL double the given number.

#### Scenario Outline: doubling \`<input>\` gives \`<output>\`

- **GIVEN** the number \`<input>\` <!-- numberGiven -->
- **WHEN** the thing is done <!-- thingDone -->
- **THEN** the result is \`<output>\` <!-- resultIs -->

##### Examples:

  | input | output |
  | ----- | ------ |
${Array.from({ length: rows }, (_, i) => `  | ${i} | ${i * 2} |`).join("\n")}
`;

describe("Rule: Each product's specs and acceptance tests live under that product", () => {
  const rows = [
    { product: "api", path: "openspec/specs/api/orders/list/spec.md", gauge: "apps/api/test/acceptance/orders/list.feature.test.ts", count: 2, other: "apps/worker/test/acceptance/orders" },
    { product: "worker", path: "openspec/specs/worker/billing/charge/spec.md", gauge: "apps/worker/test/acceptance/billing/charge.feature.test.ts", count: 1, other: "apps/api/test/acceptance/billing" },
  ];
  let root: string;

  beforeAll(() => {
    root = monorepo();
    for (const { path, count } of rows) write(root, path, spec(path, count));
    const result = spawnSync(process.execPath, [CLI, "gauge", "make"], { cwd: root, encoding: "utf8" });
    expect(result.status, result.stdout + result.stderr).toBe(0);
  });

  for (const { path, product, gauge, count, other } of rows) {
    it(`the spec \`${path}\` of \`${product}\` generates \`${gauge}\``, () => {
      expect(readFileSync(join(root, gauge), "utf8").match(/\btest\(/g)).toHaveLength(count);
      expect(existsSync(join(root, other))).toBe(false);
    });
  }
});

describe("Rule: A legacy product is declared by its folder alone and no check runs over it", () => {
  const checks = [
    { other: "api-legacy", legacy: true, checked: ["api"], unchecked: "api-legacy" },
    { other: "worker", legacy: false, checked: ["api", "worker"], unchecked: "none" },
  ];

  for (const { other, legacy, checked, unchecked } of checks) {
    const declarations = `api at apps/api, ${other} at apps/${other}${legacy ? " marked legacy" : ""}`;

    it(`with the products \`${declarations}\`, \`factory line check\` checks \`${checked.join(", ")}\` and names \`${unchecked}\` as legacy`, () => {
      const root = monorepo({
        api: activeProduct("api"),
        [other]: legacy ? { root: `apps/${other}`, legacy: true } : activeProduct(other),
      });
      breakRule(root, other);

      const result = check(root);
      const reported = [...result.stdout.matchAll(/^■ product ([^:\n]+)$/gm)].map((match) => match[1]);
      expect(reported).toEqual(checked);
      if (legacy) {
        expect(result.stdout).toContain(`■ product ${other}: legacy, unchecked`);
        expect(result.stdout).not.toContain("failing products:");
        expect(result.status, result.stderr).toBe(0);
      } else {
        expect(result.stdout).not.toContain("legacy, unchecked");
        expect(result.stdout).toContain(`failing products: ${other}`);
        expect(result.status).not.toBe(0);
      }
    }, 120_000);
  }

  it("a product declared \`api-legacy at apps/api-legacy marked legacy\` is \`accepted\`", async () => {
    const root = monorepo({ "api-legacy": { root: "apps/api-legacy", legacy: true } });
    await expect(products.projectProducts(root)).resolves.toEqual([]);
  });

  it("a product declared \`api-legacy at apps/api-legacy with no schema\` is \`refused, naming the root and the schema\`", async () => {
    const root = monorepo({ "api-legacy": { root: "apps/api-legacy" } });
    await expect(products.projectProducts(root)).rejects.toThrow(/api-legacy .* root and a schema/);
  });
});
