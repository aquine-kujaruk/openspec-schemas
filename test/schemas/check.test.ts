import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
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
      cacheDir: () => ".fallow",
      PROJECT_ROOT: ".",
      runTool: () => ({ status: 0, stdout: "", stderr: "" }),
      architecture: { ...defaults, workstreams: [], checks: wholeProduct },
      config,
      product: { elsewhere },
      archunitRules: vi.fn(),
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
