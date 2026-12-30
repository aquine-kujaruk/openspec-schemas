import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startDecisionModel } from "../../../factory/shared/test/integration/decision-model.fixture.ts";
import { change, delta } from "../support/factory-fixtures.ts";

const decisionModel = await startDecisionModel();

afterAll(() => decisionModel.stop());

/** Spec: `implementer`, "The command's own tests are generated from its specs as changes in implementation leave them". */
describe("Rule: The command's own tests are generated from its specs as changes in implementation leave them", () => {
  const REPOSITORY = fileURLToPath(new URL("../../..", import.meta.url));
  const GENERATED = "schemas/shared/cores/clean-core/workstreams/modules/modules.feature.test.ts";

  /** What the generation of that file reads: a copy of the rest would repeat these tests after every change of the repository. */
  const READ = ["factory", ":!factory/*/test/*", "schemas", "openspec/specs/architecture", "*.json", "*.ts", "*.yaml"]
    .map((path) => path.startsWith("*") ? `:(glob)${path}` : path);

  const copy = (): string => {
    const cwd = mkdtempSync(join(tmpdir(), "repository-"));
    const files = spawnSync("git", ["ls-files", "-co", "--exclude-standard", "--", ...READ], {
      cwd: REPOSITORY,
      encoding: "utf8",
    })
      .stdout.split("\n")
      .filter(
        (f) => f && existsSync(join(REPOSITORY, f)),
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
        // A model on this machine judges the tasks: the setup exports the developer's key for the rubric tests.
        env: { ...process.env, ...decisionModel.environment },
      },
    );
    expect(r.status, `${r.stdout}\n${r.stderr}`).toBe(0);
    return readFileSync(join(cwd, GENERATED), "utf8")
      .split("\n")
      .filter((l) => /^\s*test\(/.test(l)).length;
  };

  const counts = { standing: 0, notReady: 0, readyNotStarted: 0, inImplementation: 0, provedLater: 0 };

  beforeAll(() => {
    const cwd = copy();

    counts.standing = scenarios(cwd);
    change(cwd, "probe", {
      schema: "spec-plan",
      deltas: { "architecture/modules": delta() },
      parts: { questions: ["Which one?"] },
    });
    counts.notReady = scenarios(cwd);
    change(cwd, "probe", {
      schema: "spec-plan",
      deltas: { "architecture/modules": delta() },
    });
    counts.readyNotStarted = scenarios(cwd);
    writeFileSync(
      join(cwd, "openspec/changes/probe/.openspec.yaml"),
      "schema: spec-plan\ncreated: 2026-11-13\nx-stage: 'Phase 1: Step 1 works'\n",
    );
    counts.inImplementation = scenarios(cwd);
    change(cwd, "probe", {
      schema: "spec-plan",
      deltas: { "architecture/modules": delta() },
      parts: { phases: [false, false], proves: ["architecture/modules"] },
    });
    writeFileSync(
      join(cwd, "openspec/changes/probe/.openspec.yaml"),
      "schema: spec-plan\ncreated: 2026-11-13\nx-stage: 'Phase 1: Step 1 works'\n",
    );
    counts.provedLater = scenarios(cwd);
  }, 600_000); // Runs the repository generator five times.

  it("a `in implementation` change adding `1` scenario(s) to `flow/verify` leaves `3` generated for it", () => {
    expect(counts.inImplementation).toBe(counts.standing + 1);
  });

  it("a `in implementation, its delta proved by a later phase` change adding `1` scenario(s) to `flow/verify` leaves `2` generated for it", () => {
    expect(counts.provedLater).toBe(counts.standing);
  });

  it("a `ready, not started` change adding `1` scenario(s) to `flow/verify` leaves `2` generated for it", () => {
    expect(counts.readyNotStarted).toBe(counts.standing);
  });

  it("a `not ready` change adding `1` scenario(s) to `flow/verify` leaves `2` generated for it", () => {
    expect(counts.notReady).toBe(counts.standing);
  });
});
