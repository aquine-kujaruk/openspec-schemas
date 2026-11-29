import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { change, delta } from "./support/factory-fixtures.ts";

/** Spec: `implementer`, "The command's own tests are generated from its specs as changes in implementation leave them". */
describe("in the command's repository, the delta of a change in implementation has its tests before it is archived", () => {
  const REPOSITORY = fileURLToPath(new URL("../..", import.meta.url));
  const GENERATED = "schemas/shared/cores/clean-core/workstreams/modules/modules.feature.test.ts";

  const copy = (): string => {
    const cwd = mkdtempSync(join(tmpdir(), "repository-"));
    const files = spawnSync("git", ["ls-files", "-co", "--exclude-standard"], {
      cwd: REPOSITORY,
      encoding: "utf8",
    })
      .stdout.split("\n")
      .filter(
        (f) =>
          f &&
          !f.startsWith("openspec/changes/") &&
          existsSync(join(REPOSITORY, f)),
      );
    for (const file of files) {
      mkdirSync(join(cwd, dirname(file)), { recursive: true });
      cpSync(join(REPOSITORY, file), join(cwd, file));
    }
    symlinkSync(join(REPOSITORY, "node_modules"), join(cwd, "node_modules"));
    return cwd;
  };
  const scenarios = (cwd: string): number => {
    const r = spawnSync(
      process.execPath,
      [join(cwd, "factory/main.ts"), "gauge", "make"],
      {
        cwd,
        encoding: "utf8",
      },
    );
    expect(r.status, `${r.stdout}\n${r.stderr}`).toBe(0);
    return readFileSync(join(cwd, GENERATED), "utf8")
      .split("\n")
      .filter((l) => /^\s*test\(/.test(l)).length;
  };

  it("generates the scenario a change in implementation adds, and none for a change that is only ready or not ready", () => {
    const cwd = copy();
    const standing = scenarios(cwd);
    change(cwd, "probe", {
      schema: "spec-plan",
      deltas: { "architecture/modules": delta() },
      parts: { questions: ["Which one?"] },
    });
    expect(scenarios(cwd)).toBe(standing);
    change(cwd, "probe", {
      schema: "spec-plan",
      deltas: { "architecture/modules": delta() },
    });
    expect(scenarios(cwd)).toBe(standing);
    writeFileSync(
      join(cwd, "openspec/changes/probe/gate.json"),
      JSON.stringify({ phase: "Phase 1: Step 1 works", failures: 0, waitingFor: "the agent", findings: [] }),
    );
    expect(scenarios(cwd)).toBe(standing + 1);
  }, 400_000); // Runs the repository generator three times.
});
