import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { buildableProject } from "../support/floor-commands.ts";

it("opens the phases that may start under the home folder, each started, and a second call makes nothing", async () => {
  const { name, run, git, folderOf } = await buildableProject();
  const opened = run("stage", "open", name);

  expect(opened.status, opened.output).toBe(0);
  expect(opened.output).toContain(`Phase 1: Part 1: factory-api-app-domain in ${folderOf(1)}`);
  expect(git("worktree", "list")).toContain(folderOf(1));
  expect(existsSync(`${folderOf(1)}/openspec/changes/${name}/plan.md`)).toBe(true);

  const worktrees = git("worktree", "list");
  const again = run("stage", "open", name);
  expect(again.status, again.output).toBe(0);
  expect(again.output).toBe(opened.output);
  expect(git("worktree", "list")).toBe(worktrees);
}, 240_000);

it("answers in JSON each checkout with the model the order names for it", async () => {
  const { name, run, folderOf } = await buildableProject();
  const { status, output } = run("stage", "open", name, "1", "--models", "default=sonnet,1=haiku", "--json");

  expect(status, output).toBe(0);

  expect(JSON.parse(output)).toMatchObject({
    state: "opened", change: name,
    open: [{ phase: 1, title: "Phase 1: Part 1", product: "api", workstream: "app-domain", agentType: "factory-api-app-domain", checkout: folderOf(1), branch: `${name}--1`, repair: false, model: "haiku" }],
  });
}, 240_000);

it("refuses with 1 what the order names wrongly, and with 2 a change or a phase that is missing", async () => {
  const { name, run, git } = await buildableProject();
  const before = git("worktree", "list");

  const stray = run("stage", "open", name, "--models", "billing=haiku");
  expect(stray.status, stray.output).toBe(1);
  expect(stray.output).toContain("the order names a model for billing");

  const absent = run("stage", "open", "add-refunds");
  expect(absent.status, absent.output).toBe(2);
  expect(absent.output).toContain("this checkout holds no change called add-refunds");

  expect(run("stage", "open", name, "9").status).toBe(2);
  expect(git("worktree", "list")).toBe(before);
}, 240_000);

it("opens one phase at a time when the project asks for one builder at once", async () => {
  const { name, run, git, read, write } = await buildableProject();
  write("factory.config.ts", read("factory.config.ts").replace("export default {", "export default { implement: { atOnce: 1 },"));
  git("commit", "--quiet", "--all", "--message", "chore: one builder at once");

  const { status, output } = run("stage", "open", name, "--json");

  expect(status, output).toBe(0);
  expect((JSON.parse(output) as { open: { phase: number }[] }).open.map(({ phase }) => phase)).toEqual([1]);
}, 240_000);
