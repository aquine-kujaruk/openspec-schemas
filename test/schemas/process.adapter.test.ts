import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const adapter = new URL("../../factory/shared/infrastructure/adapters/process.adapter.ts", import.meta.url);

describe("self", () => {
  it.each([
    { name: "factory", output: "working tree: help" },
    { name: "consumer", output: "factory work-order standardize [change]" },
  ])("runs the command selected for a project named $name", ({ name, output }) => {
    const root = mkdtempSync(join(tmpdir(), "factory-self-"));

    try {
      writeFileSync(join(root, "package.json"), JSON.stringify({ name, type: "module" }));
      mkdirSync(join(root, "factory"));
      writeFileSync(join(root, "factory", "main.ts"), 'console.log(`working tree: ${process.argv[2]}`);');

      const probe = `
        import { ProcessAdapter } from ${JSON.stringify(adapter.href)};
        console.log(JSON.stringify(new ProcessAdapter().self(process.cwd(), ["help"])));
      `;

      const result = spawnSync(process.execPath, ["--input-type=module", "--eval", probe], { cwd: root, encoding: "utf8" });

      expect(result.status, result.stderr).toBe(0);
      expect(JSON.parse(result.stdout)).toEqual({ status: 0, output: expect.stringContaining(output) });
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
