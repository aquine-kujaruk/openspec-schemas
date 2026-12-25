import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { products } from "../../../factory/plant.ts";
import { crossingProject, EVERY_KIND } from "../../module-packages.ts";
import { writeCrossingChange } from "../../ready-change.ts";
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

/** A change of the products `api` (clean-backend) and `web` (clean-react), in a project that declares a third one, `worker`. */
describe("a change that crosses two products, through the command", () => {
  const project = crossingProject();
  const environment = { ...process.env, OPENAI_API_KEY: "", CLAUDE_PROJECT_DIR: project.root };
  const run = (...args: string[]) => project.cli(environment, ...args);
  const entityOf = (product: string) => `apps/${product}/src/billing/domain/entities/invoice.entity.ts`;

  beforeAll(() => writeCrossingChange(project));
  afterAll(() => rmSync(project.root, { recursive: true, force: true }));

  it("validates", () => {
    expect(run("work-order", "validate", "check-order")).toEqual({ status: 0, output: "ready: check-order (clean-backend)" });
  });

  it("does not validate without the walk of its crossing", () => {
    writeCrossingChange(project, { walk: null });
    const { status, output } = run("work-order", "validate", "check-order");
    writeCrossingChange(project);

    expect(status).toBe(1);
    expect(output).toContain("crossing-walked");
  });

  describe("once started", () => {
    beforeAll(() => {
      const started = run("stage", "start", "check-order");
      expect(started.status, started.output).toBe(0);
    });

    it.each([
      { product: "api", status: 0 },
      { product: "web", status: 0 },
      { product: "worker", status: 2 },
    ])("its guard answers $status to a file of $product", ({ product, status }) => {
      const authorized = run("write", "authorize", entityOf(product));

      expect(authorized.status, authorized.output).toBe(status);
      if (status) expect(authorized.output).toContain("belongs to the product worker");
    });
  });

  it("is verified over the specs and the workstreams of both products, and not without its walk", () => {
    writeCrossingChange(project, { done: true });
    const unwalked = run("work-order", "inspect", "check-order");
    const walked = run("work-order", "inspect", "check-order", "--procedure", "local-walk@local=passed");

    expect(unwalked.status).toBe(1);
    expect(unwalked.output).toContain("api/billing/pay-invoice · Paying an invoice");
    expect(unwalked.output).toContain("web/billing/pay-invoice · Paying an invoice");
    expect(unwalked.output).toMatch(/checks: failing in .*api\/app-domain.*web\/app-domain/);
    expect(unwalked.output).not.toContain("worker/");
    expect(unwalked.output).toContain("procedure local-walk in local: not executed");
    expect(walked.output).not.toContain("procedure local-walk in local: not executed");
  }, 240_000);
});

describe("a change that crosses products of every kind, through the command", () => {
  const project = crossingProject(EVERY_KIND);
  const environment = { ...process.env, OPENAI_API_KEY: "", CLAUDE_PROJECT_DIR: project.root };
  const run = (...args: string[]) => project.cli(environment, ...args);
  const many = ["api", "billing", "notifier", "web", "admin", "store", "mobile", "contracts"];

  afterAll(() => rmSync(project.root, { recursive: true, force: true }));

  it("names the one product no walk proves, and validates once a walk names them all but the one that serves nothing", () => {
    writeCrossingChange(project, { products: many, walk: "@env:local @product:api,billing,notifier,web,admin,store" });
    const without = run("work-order", "validate", "check-order");
    writeCrossingChange(project, { products: many, walk: "@env:local @product:api,billing,notifier,web,admin,store,mobile" });

    expect(without.output.match(/no walk proves \w+/g)).toEqual(["no walk proves mobile"]);
    expect(run("work-order", "validate", "check-order")).toEqual({ status: 0, output: "ready: check-order (clean-backend)" });
  });

  it("opens every folder it names and no other", () => {
    const started = run("stage", "start", "check-order");
    expect(started.status, started.output).toBe(0);

    const files = [...many.filter((name) => name !== "contracts"), "worker"].map((name) =>
      [name, name === "mobile" ? "apps/mobile/ios/OrdersView.swift" : `apps/${name}/src/billing/domain/entities/invoice.entity.ts`] as const);
    const opened = files.filter(([, file]) => run("write", "authorize", file).status === 0).map(([name]) => name);

    expect(opened).toEqual(["api", "billing", "notifier", "web", "admin", "store", "mobile"]);
  }, 120_000);

  it("is verified by the walk of an app whose schema has no workstreams, and by none of its checks", () => {
    writeCrossingChange(project, { products: ["api", "mobile"], done: true });
    const { output } = run("work-order", "inspect", "check-order");

    expect(output).toContain("procedure local-walk in local: not executed");
    expect(output).toMatch(/checks: failing in api\/app-domain(?!.*mobile)/);
    expect(output).not.toContain("end-to-end run of mobile");
  }, 240_000);
});
