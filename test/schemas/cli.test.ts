import { spawnSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { runCli } from "../../factory/shared/framework/router/cli.ts";
import type { FailureKind } from "../../factory/shared/framework/router/controller-result.ts";
import { memoryHost } from "./support/cli-transport.ts";

const CLI = fileURLToPath(new URL("../../factory/main.ts", import.meta.url));

const factory = (...args: string[]) =>
  spawnSync(process.execPath, [CLI, ...args], {
    cwd: mkdtempSync(join(tmpdir(), "cli-")),
    encoding: "utf8",
  });

describe("the CLI result", () => {
  const cases: [FailureKind | undefined, number][] = [
    [undefined, 0],
    ["refused", 2],
    ["invalid", 2],
    ["broken", 1],
  ];

  it.each(cases)("answers %s with exit code %i", async (kind, code) => {
    const { answer, output, errors } = memoryHost();
    const failure = kind && { kind, message: "failure detail" };

    expect(await answer({ lines: ["result"], warnings: ["warning"], failure })).toBe(code);
    expect(output).toEqual(["result"]);
    expect(errors).toEqual(failure ? ["warning", failure.message] : ["warning"]);
  });
});

describe("the CLI request", () => {
  it("reads piped JSON, arguments and the working directory", async () => {
    const { request } = memoryHost({ readInput: () => '{"cwd":"/hook"}' });

    expect(await request("stage hold", ["--helper"])).toEqual({
      command: "stage hold",
      args: ["--helper"],
      input: { cwd: "/hook" },
      workingDirectory: "/working",
      projectDirectory: undefined,
    });
  });

  it("uses an empty object when there is no input", async () => {
    const { request } = memoryHost();

    expect((await request("stage hold", [])).input).toEqual({});
  });

  it("uses CLAUDE_PROJECT_DIR as the project directory", async () => {
    const { request } = memoryHost({ projectDirectory: () => "/project" });

    expect((await request("stage hold", [])).projectDirectory).toBe("/project");
  });

  it("leaves stdin unread when the command does not declare input", async () => {
    const { host, output } = memoryHost({ readInput: () => { throw new Error("stdin was read"); } });

    expect(await runCli(["process", "list"], {
      "process list": { usage: "process list", handle: async ({ input }) => ({ lines: [JSON.stringify(input)] }) },
    }, host)).toBe(0);
    expect(output).toEqual(["{}"]);
  });
});

describe("help never runs a command", () => {
  it.each([["work-order standardize"], ["stage start"], ["work-order inspect"]])(
    "factory %s --help prints its usage and does nothing else",
    (command) => {
      const r = factory(...command.split(" "), "--help");
      expect(r.status, r.stderr).toBe(0);
      expect(r.stdout.trim()).toMatch(new RegExp(`^factory ${command} `));
      expect(r.stdout.trim().split("\n")).toHaveLength(1);
    },
  );

  it("rejects the former one-word command", () => {
    const result = factory("archive");
    expect(result.status, result.stderr).toBe(2);
    expect(result.stderr).toContain("Unknown command: archive");
  });

  it("factory help lists every command", () => {
    const r = factory("help");
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toMatch(/^factory work-order standardize \[change\]/m);
    expect(r.stdout.trim().split("\n").length).toBeGreaterThan(15);
  });
});
