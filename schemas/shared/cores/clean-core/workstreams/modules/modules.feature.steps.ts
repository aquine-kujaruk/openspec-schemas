import { createRubricSteps } from "../../../../../../tools/rubric-steps.ts";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect } from "vitest";
import { architecture, exampleArchitecture } from "factory/sdk";
import { ruleIds } from "factory/sdk";
import { examples, type Findings } from "factory/sdk";
import { expectations } from "factory/sdk";

const layer = basename(import.meta.filename, ".feature.steps.ts");
const ex = examples(exampleArchitecture, import.meta.dirname, layer);
const recorded = expectations(join(import.meta.dirname, `${layer}.examples.md`));
const workstream = ruleIds(architecture, basename(import.meta.dirname));

const CLI = fileURLToPath(new URL("../../../../../../factory/main.ts", import.meta.url));

const manifest = (extra: Record<string, unknown>): string => JSON.stringify({ name: "api", private: true, type: "module", ...extra });

/** What a row says a file holds, as the text written to it. */
const CONTENTS: Record<string, string> = {
  "a helper": "export const support = 1;\n",
  "a vitest test": 'import { describe, expect, it } from "vitest";\n\ndescribe("order", () => {\n  it("adds", () => {\n    expect(1 + 1).toBe(2);\n  });\n});\n',
  "a node:test test": 'import assert from "node:assert";\nimport { test } from "node:test";\n\ntest("adds", () => {\n  assert.equal(1 + 1, 2);\n});\n',
  "an end-to-end test": 'import { expect, test } from "e2e";\n\ntest("answers", async () => {\n  expect(1 + 1).toBe(2);\n});\n',
  "a test with no import": 'describe("order", () => {\n  it("adds", () => {});\n});\n',
  "a runner configuration": "export default {};\n",
  "a dependency on jest": manifest({ devDependencies: { jest: "30.0.0" } }),
  "a dependency on vitest": manifest({ devDependencies: { vitest: "5.0.5" } }),
  "a script that runs node --test": manifest({ scripts: { smoke: "node --test scripts" } }),
};

const COMPILER = '"compilerOptions":{"module":"nodenext","allowImportingTsExtensions":true,"noEmit":true}';

/** The files each layout of the delta spec gives the project in place of the `tsconfig.json` at its root. */
const TSCONFIGS: Record<string, Record<string, string>> = {
  "at the root": { "tsconfig.json": `{${COMPILER},"include":["apps"]}` },
  "in the product's folder": { "apps/api/tsconfig.json": `{${COMPILER},"include":["src"]}` },
  "at the root and in the product's folder": {
    "tsconfig.json": `{${COMPILER},"include":["apps"]}`,
    "apps/api/tsconfig.json": `{${COMPILER},"include":["src"]}`,
  },
  missing: {},
  "at the root, leaving the tests out": { "tsconfig.json": `{${COMPILER},"include":["apps"],"exclude":["**/*.test.ts"]}` },
  "at the root, with its files in a referenced one": {
    "tsconfig.json": '{"files":[],"references":[{"path":"./tsconfig.app.json"}]}',
    "tsconfig.app.json": '{"compilerOptions":{"module":"nodenext","allowImportingTsExtensions":true,"composite":true},"include":["apps"]}',
  },
  unreadable: { "tsconfig.json": "{ not json" },
};

/** What each instruction of the delta spec reads as in a report. */
const INSTRUCTIONS: Record<string, string> = {
  "that the rules of names, shape and imports judged nothing": "The rules of names, shape and imports judged nothing",
  "to repair the file and run the check again": "Repair the file and run the check again.",
  "not to move the file or rename it to pass": "Do not move the file and do not rename it to pass.",
  "to say what it was proving and which kind proves it": "Say what you were trying to prove and which kind proves it",
  "to stop and have a separate agent review its reason": "stop: have a separate agent review what took your work outside the design",
  "to ask the person only if the reason stands": "ask the person, with the evidence, only if that reason stands",
};

export function createSteps() {
  const semantic = createRubricSteps(layer, import.meta.dirname);
  let current = "";
  let asked = "";
  let broken: Findings = new Map();
  let all: Record<string, string[]> = {};
  let fixture: string;
  let scopeStatus: number | null;
  let scopeOutput = "";

  const write = (file: string, contents: string): void => {
    const path = join(fixture, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, contents);
  };

  return {
    // Context
    async exampleFolder(example: string): Promise<void> {
      current = example;
    },
    productWithModulePackages(packages: string): void {
      fixture = mkdtempSync(join(tmpdir(), "module-tests-"));
      write("package.json", '{"name":"module-tests","type":"module"}');
      write("tsconfig.json", '{"compilerOptions":{"module":"nodenext","allowImportingTsExtensions":true,"noEmit":true},"include":["apps"]}');
      write("factory.config.ts", `export default { products: { api: { root: "apps/api", schema: "clean-backend", transports: ["cli"], modulePackages: ${packages === "on"} } } };`);
      write("apps/api/src/main.ts", "export {};\n");

      for (const module of ["orders", "billing", "shared"])
        write(`apps/api/src/${module}/domain/schemas/${module}.schema.ts`, `export const ${module}Keys = ["id"];\n`);
    },
    testImportsFixtureOf(owner: string): void {
      write(`apps/api/src/${owner}/test/integration/server.fixture.ts`, 'export const server = "local";\n');
      write(
        "apps/api/src/orders/test/integration/orders-repository.test.ts",
        `import { server } from "../../../${owner}/test/integration/server.fixture.ts";\n\nexport const run = () => server;\n`,
      );
    },
    async referenceFolder(): Promise<void> {
      current = "reference";
    },
    anotherModuleHasFinding(): void {
      fixture = mkdtempSync(join(tmpdir(), "module-scope-"));
      write("package.json", '{"name":"module-scope","type":"module"}');
      write("tsconfig.json", '{"compilerOptions":{"module":"nodenext"},"include":["factory"]}');
      write("factory.config.ts", 'export default { schema: "clean-backend", transports: ["cli"], modulePackages: false, modules: "factory/*", entry: ["factory/main.ts"] };');
      write("factory/shared/framework/router/cli.ts", "export {};\n");
      write("factory/main.ts", 'import "./shared/framework/router/cli.ts";\nimport { isReady } from "./production/domain/schemas/work-order.schema.ts"; console.log(isReady({ status: "ready" }));');
      write("factory/shared/domain/schemas/status.schema.ts", 'export type Status = { status: string };\nexport const StatusSchema = { keys: ["status"] };');
      write("factory/production/domain/schemas/work-order.schema.ts", `
import type { Status } from "../../../shared/domain/schemas/status.schema.ts";
export const WorkOrderSchema = { keys: ["status"] };
export const isReady = (value: Status) => value.status === "ready";
`);
    },
    lineHasUnusedFile(): void {
      write("factory/production/domain/schemas/unreached.schema.ts", 'export const LegacySchema = { keys: ["unreached"] };');
    },
    fileAt(path: string): void {
      write(path, "export const support = 1;\n");
    },
    fileHolding(path: string, content: string): void {
      expect(Object.keys(CONTENTS)).toContain(content);
      write(path, path.endsWith(".json") && content === "a runner configuration" ? "{}\n" : CONTENTS[content]!);
    },
    projectWithoutTsconfig(): void {
      rmSync(join(fixture, "tsconfig.json"));
    },
    projectTsconfigIs(tsconfig: string): void {
      expect(Object.keys(TSCONFIGS)).toContain(tsconfig);
      rmSync(join(fixture, "tsconfig.json"));
      for (const [path, body] of Object.entries(TSCONFIGS[tsconfig]!)) write(path, body);
    },

    // Action
    async ruleChecked(rule: string): Promise<void> {
      asked = rule;
      broken = await ex.violations(current, rule);
    },
    modulesWorkstreamChecked(): void {
      const result = spawnSync(process.execPath, [CLI, "line", "check", "--workstream", "modules", "--product", "api"], {
        cwd: fixture, encoding: "utf8",
      });
      scopeStatus = result.status;
      scopeOutput = result.stdout + result.stderr;
    },
    async workstreamChecked(): Promise<void> {
      all = await ex.all(current, workstream);
    },
    moduleScopeChecked(scope: string): void {
      const args = scope === "whole line" ? [] : ["--module", scope];
      const result = spawnSync(process.execPath, [CLI, "line", "check", ...args], {
        cwd: fixture, encoding: "utf8",
      });
      scopeStatus = result.status;
      scopeOutput = result.stdout + result.stderr;
    },
    async rubricJudged(row: string): Promise<void> {
      await semantic.judge(row, current);
    },

    // Outcome
    async brokenAsExpected(): Promise<void> {
      recorded.check(current, asked, broken);
    },
    isolationOutcome(outcome: string): void {
      try {
        expect(scopeOutput).toContain("archunit (names and shape)");
        expect(scopeOutput.includes("modules-are-isolated ·"), scopeOutput).toBe(outcome === "breaks");
      } finally {
        rmSync(fixture, { recursive: true, force: true });
      }
    },
    async noBrokenFiles(): Promise<void> {
      expect(all, `${current}`).toEqual({});
    },
    async moduleScopeOutcome(outcome: string): Promise<void> {
      try {
        const ruled = outcome !== "neither the rule violation nor the unused file";
        const unused = outcome === "the rule violation and the unused file";
        expect(scopeStatus, scopeOutput).toBe(ruled ? 1 : 0);
        expect(scopeOutput.includes("[no-magic-closed-set-strings]"), scopeOutput).toBe(ruled);
        expect(scopeOutput.includes("unreached.schema.ts"), scopeOutput).toBe(unused);
      } finally {
        rmSync(fixture, { recursive: true, force: true });
      }
    },
    strayTestReported(path: string, reported: string): void {
      try {
        const named = scopeOutput.split("\n").some((line) => line.includes(path) && line.includes("[tests-live-in-their-module]"));

        expect(scopeOutput).toContain("archunit (names and shape)");
        expect(named, scopeOutput).toBe(reported === "yes");
        if (named) expect(scopeStatus, scopeOutput).toBe(1);
      } finally {
        rmSync(fixture, { recursive: true, force: true });
      }
    },
    ruleReportsPath(rule: string, path: string, reported: string): void {
      try {
        const named = scopeOutput.split("\n").some((line) => line.includes(`${path}: [${rule}]`));

        expect(scopeOutput).toContain("archunit (names and shape)");
        expect(named, scopeOutput).toBe(reported === "yes");
        if (named) expect(scopeStatus, scopeOutput).toBe(1);
      } finally {
        rmSync(fixture, { recursive: true, force: true });
      }
    },
    reportTells(rule: string, path: string, instruction: string): void {
      try {
        const report = scopeOutput.split("\n").find((line) => line.includes(`${path}: [${rule}]`));

        expect(Object.keys(INSTRUCTIONS)).toContain(instruction);
        expect(report, scopeOutput).toBeDefined();
        expect(report).toContain(INSTRUCTIONS[instruction]);
      } finally {
        rmSync(fixture, { recursive: true, force: true });
      }
    },
    rubricVerdict(verdict: string): void {
      semantic.check(verdict);
    },
  };
}
