import { defaults } from "../../../schemas/spec-plan/schema.ts";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { sdkExpectations } from "../../../factory/plant.ts";
import { GherkinAdapter } from "../../../factory/inspection/infrastructure/adapters/gherkin.adapter.ts";
import type { Findings } from "../../../factory/inspection/infrastructure/adapter-interfaces/architecture-samples.adapter-interface.ts";
import { ProcessAdapter } from "../../../factory/shared/infrastructure/adapters/process.adapter.ts";
import { linkTypeTooling, scratchProject, write } from "../support/factory-fixtures.ts";

const { runTool, self } = new ProcessAdapter();

const fixtures: string[] = [];
const scratch = () => {
  const root = scratchProject("linting-spec-");
  fixtures.push(root);
  write(root, "src/shared/framework/router/cli.ts", "export {};\n");
  write(root, "src/main.ts", 'import "./shared/framework/router/cli.ts";\nexport const start = () => 1;\n');
  return root;
};
afterEach(() => {
  for (const root of fixtures.splice(0)) rmSync(root, { recursive: true, force: true });
});

const check = (root: string, ...args: string[]) => self(root, ["line", "check", ...args]);
const invoice = "src/billing/domain/entities/invoice.entity.ts";
const forbidden = "export const at = () => process.cwd();\n";

describe("Rule: The architecture pipeline fails on any violation", () => {
  it("A clean product", () => {
    const root = scratch();
    linkTypeTooling(root);
    const result = check(root);
    expect(result.status, result.output).toBe(0);
  });
  it("One violation anywhere", () => {
    const root = scratch();
    write(root, invoice, forbidden);
    const result = check(root);
    expect(result.status, result.output).toBe(1);
    expect(result.output).toContain(invoice);
    expect(result.output).toContain("no-environment");
  });
});

describe("Rule: A layer can be checked alone", () => {
  it("Checking one layer of one module", () => {
    const root = scratch();
    write(root, invoice, forbidden);
    write(root, invoice.replace("billing", "orders"), forbidden);
    write(root, "src/billing/application/use-cases/improper.use-case.ts", "export function execute() {}\n");
    const result = check(root, "--layer", "domain", "--module", "billing");
    expect(result.status, result.output).toBe(1);
    expect(result.output).toContain(invoice);
    expect(result.output).toContain("no-environment");
    expect(result.output).not.toContain("src/orders/");
    expect(result.output).not.toContain("improper.use-case.ts");
  });
  it("Unknown layer", () => {
    const result = check(scratch(), "--layer", "nothing");
    expect(result.status, result.output).toBe(2);
    expect(result.output).toContain("Unknown layer: nothing. Layers:");
    expect(result.output).toContain("domain");
  });
});

describe("Rule: Files that carry markup are checked like any other source file", () => {
  for (const file of [invoice, `${invoice}x`]) {
    it(`the rule \`no-environment\` broken in \`${file}\` is reported`, () => {
      const root = scratch();
      write(root, file, forbidden);
      const result = check(root, "--layer", "domain");
      expect(result.status, result.output).toBe(1);
      expect(result.output).toContain("no-environment");
      expect(result.output).toContain(file);
    });
  }
});

const drawing = (cases: string[]) => `# Domain

## Purpose

The domain decides business rules away from environmental resources.

## Requirements

### Requirement: no-environment · the domain uses no environment

The domain SHALL use no process environment.

#### Scenario Outline: \`<case>\` breaks \`<rule>\`

- **GIVEN** the example \`<case>\` <!-- exampleFolder -->
- **WHEN** \`<rule>\` is checked <!-- ruleChecked -->
- **THEN** the recorded finding is reported <!-- brokenAsExpected -->

##### Examples:

  | case | rule |
  | ---- | ---- |
${cases.map((name) => `  | ${name} | no-environment |`).join("\n")}
`;

function layerFixture() {
  const root = scratch();
  const layer = "openspec/specs/architecture/domain/spec.md";
  const output = join(root, "app-domain");
  mkdirSync(output);
  const messages: string[] = [];
  const gauges = new GherkinAdapter({
    async layoutOf() {
      return { repository: true, options: defaults, adapterFolders: () => [output] };
    },
    productTestOf: () => "",
    mergedSpecs: async () => undefined,
    DEVELOPING: true,
    PROJECT_ROOT: root,
    rubricExamples: () => "",
    runTool(tool, args, options) {
      const result = runTool(tool, args, { ...options, show: false });
      messages.push(result.stdout, result.stderr);
      return result;
    },
    config: { ...defaults, productSpecs: "openspec/specs/product/*/*/spec.md", acceptance: "test/acceptance" },
    loadSchema: async () => undefined,
    schemaNames: () => [],
    emitSchema: () => undefined,
    schemaFiles: () => ({}),
  });
  write(root, layer, drawing(["calls-environment"]));
  return {
    gauges, messages,
    test: join(output, "domain.feature.test.ts"),
    example: join(output, "domain.examples.md"),
    addCase: () => write(root, layer, drawing(["calls-environment", "reads-environment"])),
  };
}

describe("Rule: Linter tests are generated from the layer specs", () => {
  it("A rule gains a counterexample in its spec", async () => {
    const layer = layerFixture();
    const rule = "no-environment";
    const name = "reads-environment";
    expect((await layer.gauges.makeGauges([])).exitStatus, layer.messages.join("\n")).toBe(0);
    expect(readFileSync(layer.test, "utf8")).not.toContain(name);
    layer.addCase();
    expect((await layer.gauges.makeGauges([])).exitStatus, layer.messages.join("\n")).toBe(0);
    expect(readFileSync(layer.test, "utf8")).toContain("`reads-environment` breaks `no-environment`");

    const recorded: Findings = new Map([[invoice, new Set(["fallow", "oxlint"])]]);
    const sample = `## ${rule}\n\n### ${name}\n\n\`\`\`ts ${invoice}\n${forbidden}\`\`\`\n`;
    writeFileSync(layer.example, `## ${rule}\n`);
    expect(() => sdkExpectations(layer.example).check(name, rule, recorded)).toThrow(/no expectation/);
    writeFileSync(layer.example, sample + "\n```expect\n(no findings)\n```\n");
    expect(() => sdkExpectations(layer.example).check(name, rule, new Map())).toThrow(/in no file/);
    writeFileSync(layer.example, sample + `\n\`\`\`expect\n- ${invoice} (fallow, oxlint)\n\`\`\`\n`);
    sdkExpectations(layer.example).check(name, rule, recorded);
  });

  it("Stale generated tests", async () => {
    const layer = layerFixture();
    expect((await layer.gauges.makeGauges([])).exitStatus, layer.messages.join("\n")).toBe(0);
    layer.addCase();
    expect((await layer.gauges.makeGauges(["--check"])).exitStatus).toBe(1);
    expect(layer.messages.join("\n")).toContain("domain.feature.test.ts");
  });
});
