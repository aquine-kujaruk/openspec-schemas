import { chmodSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OpenSpecAdapter } from "../../../shared/infrastructure/adapters/openspec.adapter.ts";
import { fakeGithub, scratchProject } from "../../../../test/schemas/support/factory-fixtures.ts";
import { StageMarkAdapter } from "../../infrastructure/adapters/stage-mark.adapter.ts";

const ORDER = "add-orders";
const REPOSITORY = "acme/shop";

describe("the issues a start marks", () => {
  let root = "";
  let github: ReturnType<typeof fakeGithub>;

  const issue = (number: number, labels: string[] = [], children: number[] = []) =>
    ({ number, id: number, title: `#${number}`, body: "", state: "open", labels: labels.map((name) => ({ name })), children });

  beforeEach(() => {
    root = scratchProject("stage-mark-");
    github = fakeGithub();
    vi.stubEnv("PATH", github.path);

    writeFileSync(join(github.home, "github.json"), JSON.stringify({
      labels: [], standing: [], issues: [issue(46, ["plan"], [47, 48, 49]), issue(47, ["closed"]), issue(48, ["urgent"]), issue(49)],
    }));

    new OpenSpecAdapter(root).savePublishedState(ORDER, {
      files: "a", issues: {}, pieces: { "plan.md": { issue: 46, text: "b" }, "phase 1": { issue: 47, text: "c" }, "phase 2": { issue: 48, text: "d" }, "specs/a/spec.md": { issue: 49, text: "e" } },
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    for (const folder of [root, github.home]) rmSync(folder, { recursive: true, force: true });
  });

  /** Makes `gh` count its calls, and fail when it is told to. */
  const recordCalls = (fails = false) => {
    const calls = join(github.home, "calls");
    writeFileSync(calls, "");
    const answer = fails ? "process.exit(1);" : readFileSync(join(github.home, "gh"), "utf8").replace(/^#!.*\n/, "");
    writeFileSync(join(github.home, "gh"), `#!/usr/bin/env node\nrequire("node:fs").appendFileSync(${JSON.stringify(calls)}, process.argv.slice(2, 5).join(" ") + "\\n");\n${answer}`);
    chmodSync(join(github.home, "gh"), 0o755);

    return () => readFileSync(calls, "utf8").trim().split("\n");
  };

  it("reads the labels of every phase in one call", () => {
    const calls = recordCalls();

    expect(new StageMarkAdapter(root, true, REPOSITORY).labelsOf(ORDER)).toEqual({ 1: ["closed"], 2: ["urgent"] });
    expect(calls()).toEqual(["api repos/acme/shop/issues/46/sub_issues?per_page=100&page=1 --method"]);
  });

  it("writes the labels of the issue of one phase and leaves its text", () => {
    expect(new StageMarkAdapter(root, true, REPOSITORY).setLabels(ORDER, 2, ["urgent", "building"])).toBe(true);
    expect(github.issues().find(({ number }) => number === 48)).toMatchObject({ title: "#48", labels: [{ name: "urgent" }, { name: "building" }] });
  });

  it("answers that GitHub was not reached when the call fails or the change was never published here", () => {
    const marks = new StageMarkAdapter(root, true, REPOSITORY);
    expect(marks.labelsOf("another")).toBe("unreachable");
    expect(marks.setLabels("another", 1, [])).toBe(false);

    recordCalls(true);
    expect(marks.labelsOf(ORDER)).toBe("unreachable");
    expect(marks.setLabels(ORDER, 1, [])).toBe(false);
  });

  it("asks nothing in a project that keeps its changes in the folder", () => {
    const calls = recordCalls();

    expect(new StageMarkAdapter(root, false).labelsOf(ORDER)).toBeUndefined();
    expect(calls()).toEqual([""]);
  });
});
