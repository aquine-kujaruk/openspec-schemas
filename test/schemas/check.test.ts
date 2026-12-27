import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { runFilesIn } from "../../factory/shared/test/integration/module-packages.fixture.ts";
import { LintAdapter } from "../../factory/inspection/infrastructure/adapters/lint.adapter.ts";
import { defaults } from "../../schemas/spec-plan/schema.ts";
import { wholeProduct } from "../../schemas/shared/cores/clean-core/checks.ts";
import { checkStructuralClones } from "./support/structural-clone-fixture.ts";

describe("repository type check", () => {
  it("uses the TypeScript installation selected by the workspace", () => {
    const manifest = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"));
    const settings = JSON.parse(readFileSync(new URL("../../.vscode/settings.json", import.meta.url), "utf8"));
    const compiler = JSON.parse(readFileSync(new URL("../../node_modules/typescript/package.json", import.meta.url), "utf8"));

    expect(manifest.scripts.typecheck).toBe("node_modules/.bin/tsc --noEmit");
    expect(settings["typescript.tsdk"]).toBe("node_modules/typescript/lib");
    expect(settings["typescript.enablePromptUseWorkspaceTsdk"]).toBe(true);
    expect(compiler.version).toBe(manifest.dependencies.typescript);
  });
});

describe("whole-product checks", () => {
  it("rejects structural clones with renamed identifiers and changed literals", () => {
    const result = checkStructuralClones(true);
    expect(result.status, result.output).toBe(1);
    expect(result.output).toContain("exceeds threshold (2.0%)");
  });

  it("accepts the same reference module without a duplicate", () => {
    const result = checkStructuralClones(false);
    expect(result.status, result.output).toBe(0);
    expect(result.output).toContain("duplication-below-threshold (whole product)");
  });

  it.each([
    { ignore: [], elsewhere: [] },
    { ignore: ["tools/**"], elsewhere: [] },
    { ignore: ["tools/**", "!tools/in-line.ts"], elsewhere: ["worker/**"] },
  ])("scope each check with $ignore and $elsewhere", async ({ ignore, elsewhere }) => {
    const config = { ...defaults, ignore, unit: "tests/core" };
    const writeFileSync = vi.fn();
    const { check } = new LintAdapter({
      files: { globSync: () => [], writeFileSync },
      fileOf: vi.fn(),
      generate: vi.fn(),
      withUpstream: vi.fn(),
      runFiles: runFilesIn(".fallow"),
      PROJECT_ROOT: ".",
      runTool: () => ({ status: 0, stdout: "", stderr: "" }),
      architecture: { ...defaults, workstreams: [], checks: wholeProduct },
      config,
      product: { elsewhere },
      archunitRules: vi.fn(),
      graphFiles: vi.fn(),
    });

    expect(await check(["--whole"])).toBe(0);

    const written = Object.fromEntries(
      writeFileSync.mock.calls.map(([file, body]) => [file, JSON.parse(body)]),
    );
    const deadCode = written[join(".fallow", "no-unused-files.json")];
    const duplicates = written[join(".fallow", "duplication-below-threshold.json")];
    // The end-to-end tests of a server are files of the product like any other: nothing leaves them out.
    expect(deadCode.ignorePatterns ?? []).toEqual([...elsewhere, ...ignore]);
    expect(duplicates.ignorePatterns).toEqual([
      `${defaults.acceptance}/**/*.feature.test.ts`,
      // No end-to-end test counts in the duplication limit; their fixtures do.
      "**/*.e2e.ts",
      ...elsewhere,
      ...ignore,
    ]);
    expect(deadCode.entry).toContain("tests/core/**/*.test.ts");
  });
});

// Spec architecture/modules, import-graph-is-read: the rules read every source file of the product through the import graph.
describe("the import graph the rules read", () => {
  const SOURCE = "src/orders/domain/entities/order.entity.ts";
  const GRAPH_RULE = "import-graph-is-read";

  /** The product holds one source and one generated acceptance test, which the rules do not need to read. */
  const sourcesOf = (pattern: string): string[] =>
    pattern === "src/**/*.ts" ? [SOURCE, "src/orders/test/acceptance/list-orders.feature.test.ts"] : [];

  const checking = (graphFiles: (tsconfig: string) => Promise<string[]>) => {
    const writeFileSync = vi.fn();
    const ruleCheck = vi.fn(async () => []);
    const findings: Array<{ file: string; standard: string }> = [];
    const said: string[] = [];

    const { check } = new LintAdapter({
      files: { globSync: sourcesOf as never, writeFileSync },
      fileOf: vi.fn(),
      generate: async () => 0,
      withUpstream: vi.fn(),
      runFiles: runFilesIn(".fallow"),
      PROJECT_ROOT: ".",
      runTool: () => ({ status: 0, stdout: "", stderr: "" }),
      architecture: { ...defaults, checks: [], workstreams: [{ id: "modules", checks: [], dependsOn: [], layers: [{ name: "modules" }] }] },
      config: { ...defaults, modules: "src/*" },
      product: { elsewhere: [] },
      archunitRules: () => [{ rules: [{ id: "domain-vocabulary", title: "names", check: ruleCheck }] }],
      graphFiles,
    });

    return {
      run: () => check([], (finding) => findings.push(finding), (line) => said.push(line)),
      findings, said, ruleCheck,
      written: () => writeFileSync.mock.calls.map(([file, body]) => ({ file: String(file), body: JSON.parse(String(body)) }))
        .find(({ file }) => file.endsWith(".tsconfig.json")),
    };
  };

  it("is read from the root of the project, over the project's tsconfig and the product's sources", async () => {
    const { run, written, ruleCheck, findings } = checking(async () => [SOURCE]);

    expect(await run()).toBe(0);
    const { file, body } = written()!;
    const original = resolve("tsconfig.json");

    expect(dirname(file)).toBe(".");
    expect(body).toEqual({ extends: original, references: [{ path: original }], files: [resolve(SOURCE)] });
    expect(ruleCheck).toHaveBeenCalledOnce();
    expect(findings).toEqual([]);
  });

  it("fails naming each source the graph lacks, and runs no rule over it", async () => {
    const { run, ruleCheck, findings, said } = checking(async () => []);

    expect(await run()).toBe(1);
    expect(findings).toEqual([{ file: SOURCE, standard: GRAPH_RULE, tool: "archunit" }]);
    expect(said.join("\n")).toContain(`${SOURCE}: [${GRAPH_RULE}] this source file of the product is not in the import graph`);
    expect(said.join("\n")).not.toContain("no violations");
    expect(ruleCheck).not.toHaveBeenCalled();
  });

  it("fails naming the tsconfig when the graph cannot be read", async () => {
    const { run, ruleCheck, findings, said } = checking(async () => { throw new Error("Invalid TypeScript config: '}' expected.\n  at somewhere"); });

    expect(await run()).toBe(1);
    expect(findings).toEqual([{ file: "tsconfig.json", standard: GRAPH_RULE, tool: "archunit" }]);
    expect(said.join("\n")).toContain(`tsconfig.json: [${GRAPH_RULE}] the import graph of the product could not be read: Invalid TypeScript config: '}' expected. The rules of names, shape and imports judged nothing. Repair the file and run the check again.`);
    expect(ruleCheck).not.toHaveBeenCalled();
  });
});
