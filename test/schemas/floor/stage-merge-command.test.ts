import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { buildableProject } from "../support/floor-commands.ts";

it("merges a closed and certified phase with its commits as they were, and removes its checkout", async () => {
  const { name, run, git, read, folderOf, build, certify } = await buildableProject();
  expect(run("stage", "open", name, "1").status).toBe(0);

  const pending = run("stage", "merge", name, "1");
  expect(pending.status, pending.output).toBe(1);
  expect(pending.output).toContain("not closed:");
  expect(existsSync(folderOf(1))).toBe(true);

  const commit = build(1);
  const open = run("stage", "merge", name, "1");
  expect(open.status, open.output).toBe(1);
  expect(open.output).toContain("it has no closing commit");

  const closed = certify(1);
  expect(closed.status, closed.output).toBe(0);
  const merged = run("stage", "merge", name, "1");
  expect(merged.status, merged.output).toBe(0);
  expect(merged.output).toContain(`phase 1 of ${name} is merged — ${git("rev-parse", "HEAD")}`);
  expect(git("log", "--format=%H", "--first-parent", "HEAD^2")).toContain(commit);
  expect(existsSync(folderOf(1))).toBe(false);
  expect(git("branch", "--list", `${name}--1`)).toBe("");
  expect(read(`openspec/changes/${name}/plan.md`).split("### Phase 2:")[0]).not.toContain("- [ ]");
}, 240_000);

it("exits 2 for a phase with no checkout, and for one the plan lacks", async () => {
  const { name, run } = await buildableProject();
  const unopened = run("stage", "merge", name, "1");

  expect(unopened.status, unopened.output).toBe(2);
  expect(unopened.output).toContain("phase 1 of check-order has no checkout");
  expect(run("stage", "merge", name, "9").status).toBe(2);
}, 240_000);
