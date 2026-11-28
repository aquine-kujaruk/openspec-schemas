import { spawnSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const CLI = fileURLToPath(new URL("../../factory/main.ts", import.meta.url));

const factory = (...args: string[]) =>
  spawnSync(process.execPath, [CLI, ...args], {
    cwd: mkdtempSync(join(tmpdir(), "cli-")),
    encoding: "utf8",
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
