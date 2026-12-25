import { createRubricSteps } from "../../../../tools/rubric-steps.ts";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, onTestFinished } from "vitest";
import { architecture, exampleArchitecture } from "factory/sdk";
import { ruleIds } from "factory/sdk";
import { examples, type Findings } from "factory/sdk";
import { expectations } from "factory/sdk";

const layer = basename(import.meta.filename, ".feature.steps.ts");
const ex = examples(exampleArchitecture, import.meta.dirname, layer);
const recorded = expectations(join(import.meta.dirname, `${layer}.examples.md`));
const workstream = ruleIds(architecture, basename(import.meta.dirname));

const CLI = fileURLToPath(new URL("../../../../factory/main.ts", import.meta.url));
const TSCONFIG = '{"compilerOptions":{"module":"esnext","moduleResolution":"bundler","jsx":"preserve","noEmit":true},"include":["src"]}';

export function createSteps() {
  let project = "";
  let output = "";

  const write = (path: string, body: string): void => {
    mkdirSync(dirname(join(project, path)), { recursive: true });
    writeFileSync(join(project, path), body);
  };

  const semantic = createRubricSteps(layer, import.meta.dirname);
  let current = "";
  let asked = "";
  let broken: Findings = new Map();
  let all: Record<string, string[]> = {};
  return {
    // Context
    async exampleFolder(example: string): Promise<void> {
      current = example;
    },
    reactProductAt(folder: string): void {
      const root = folder === "the root of the project" ? "." : folder;

      project = mkdtempSync(join(tmpdir(), "react-product-"));
      onTestFinished(() => rmSync(project, { recursive: true, force: true }));
      write("package.json", '{"name":"react-product","type":"module"}');
      write("factory.config.ts", `export default { products: { web: { root: ${JSON.stringify(root)}, schema: "clean-react" } } };`);
      write(join(root, "tsconfig.json"), TSCONFIG);
    },
    jsxFile(path: string): void {
      write(path, "export const Card = () => <div />;\n");
    },
    async referenceFolder(): Promise<void> {
      current = "reference";
    },

    // Action
    async ruleChecked(rule: string): Promise<void> {
      asked = rule;
      broken = await ex.violations(current, rule);
    },
    uiLayerChecked(): void {
      const ran = spawnSync(process.execPath, [CLI, "line", "check", "--layer", "ui", "--product", "web"], { cwd: project, encoding: "utf8" });

      output = ran.stdout + ran.stderr;
    },
    async workstreamChecked(): Promise<void> {
      all = await ex.all(current, workstream);
    },
    async rubricJudged(row: string): Promise<void> {
      await semantic.judge(row, current);
    },

    // Outcome
    async brokenAsExpected(): Promise<void> {
      recorded.check(current, asked, broken);
    },
    jsxRuleReports(path: string, reported: string): void {
      expect(output).toContain("archunit (names and shape)");
      expect(output.split("\n").some((line) => line.includes(`${path}: [jsx-only-in-ui]`)), output).toBe(reported === "yes");
    },
    async noBrokenFiles(): Promise<void> {
      expect(all, `${current}`).toEqual({});
    },
    rubricVerdict(verdict: string): void {
      semantic.check(verdict);
    },
  };
}
