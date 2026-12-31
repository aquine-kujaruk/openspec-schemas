import { existsSync, writeFileSync } from "node:fs";
import { expect, it } from "vitest";
import { buildableProject } from "../support/floor-commands.ts";

it("puts what a checkout holds away on its branch, and takes it up again", async () => {
  const { name, run, git, folderOf } = await buildableProject();
  expect(run("stage", "open", name, "1").status).toBe(0);
  writeFileSync(`${folderOf(1)}/half.txt`, "half\n");
  const dropped = run("stage", "drop", name);

  expect(dropped.status, dropped.output).toBe(0);
  expect(dropped.output).toContain(`phase 1: its checkout is removed, its work is on the branch ${name}--1`);
  expect(existsSync(folderOf(1))).toBe(false);
  expect(git("show", `${name}--1:half.txt`)).toBe("half");

  expect(run("stage", "open", name, "1").status).toBe(0);
  expect(existsSync(`${folderOf(1)}/half.txt`)).toBe(true);
}, 240_000);

it("removes a checkout that holds nothing with its branch, and leaves the feedback it is asked for", async () => {
  const { name, run, git, read, folderOf } = await buildableProject();
  expect(run("stage", "open", name, "1").status).toBe(0);
  const dropped = run("stage", "drop", name, "1", "--raise", "1", "--json");

  expect(dropped.status, dropped.output).toBe(0);
  expect(JSON.parse(dropped.output)).toEqual({ state: "dropped", change: name, putAway: [{ phase: 1, branch: `${name}--1`, kept: false }], raised: 1 });
  expect(existsSync(folderOf(1))).toBe(false);
  expect(git("branch", "--list", `${name}--1`)).toBe("");
  expect(read(`openspec/changes/${name}/feedback.json`)).toContain("the implement phase");
}, 240_000);

it("exits 2 for a change this checkout does not hold", async () => {
  const { run } = await buildableProject();

  expect(run("stage", "drop", "add-refunds").status).toBe(2);
}, 120_000);
