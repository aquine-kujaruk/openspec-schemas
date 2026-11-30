import { spawnSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { answer, requestOf, runCli } from "../../factory/shared/framework/router/cli.ts";
import type { FailureKind } from "../../factory/shared/framework/router/controller-result.ts";
import type { CliHost } from "../../factory/shared/infrastructure/adapter-interfaces/terminal.adapter-interface.ts";

const CLI = fileURLToPath(new URL("../../factory/main.ts", import.meta.url));

const factory = (...args: string[]) =>
  spawnSync(process.execPath, [CLI, ...args], {
    cwd: mkdtempSync(join(tmpdir(), "cli-")),
    encoding: "utf8",
  });

function memoryHost(overrides: Partial<CliHost> = {}) {
  const output: string[] = [];
  const errors: string[] = [];
  const host: CliHost = {
    version: () => "1.0.0",
    extraCommands: async () => ({}),
    selectedProduct: () => undefined,
    selectProduct: () => {},
    products: async () => [],
    runForProduct: () => 0,
    say: (line) => output.push(line),
    warn: (line) => errors.push(line),
    readInput: () => "",
    workingDirectory: () => "/working",
    projectDirectory: () => undefined,
    ...overrides,
  };

  return { host, output, errors };
}

describe("the CLI result", () => {
  const cases: [FailureKind | undefined, number][] = [
    [undefined, 0],
    ["refused", 2],
    ["invalid", 2],
    ["broken", 1],
  ];

  it.each(cases)("answers %s with exit code %i", (kind, code) => {
    const { host, output, errors } = memoryHost();
    const failure = kind && { kind, message: "failure detail" };

    expect(answer({ lines: ["result"], warnings: ["warning"], failure }, host)).toBe(code);
    expect(output).toEqual(["result"]);
    expect(errors).toEqual(failure ? ["warning", failure.message] : ["warning"]);
  });
});

describe("the CLI request", () => {
  it("reads piped JSON, arguments and the working directory", async () => {
    const { host } = memoryHost({ readInput: () => '{"cwd":"/hook"}' });

    expect(await requestOf("stage hold", ["--helper"], host, true)).toEqual({
      command: "stage hold",
      args: ["--helper"],
      input: { cwd: "/hook" },
      workingDirectory: "/working",
      projectDirectory: undefined,
    });
  });

  it("uses an empty object when there is no input", async () => {
    const { host } = memoryHost();

    expect((await requestOf("stage hold", [], host, true)).input).toEqual({});
  });

  it("uses CLAUDE_PROJECT_DIR as the project directory", async () => {
    const { host } = memoryHost({ projectDirectory: () => "/project" });

    expect((await requestOf("stage hold", [], host, true)).projectDirectory).toBe("/project");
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
