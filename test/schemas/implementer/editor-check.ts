import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { write } from "../support/factory-fixtures.ts";

const repository = fileURLToPath(new URL("../../../", import.meta.url));
const source = "src/orders/framework/orders.composition.ts";

async function expectEditorDiagnostic(root: string, sdk: string, code: number) {
  const server = spawn(process.execPath, [join(root, sdk, "tsserver.js")], { cwd: root, timeout: 30_000 });
  const lines = createInterface({ input: server.stdout });
  const argumentsForFile = { file: join(root, source), projectRootPath: root };

  try {
    const commands = ["open", "projectInfo", "semanticDiagnosticsSync"];
    for (const [index, command] of commands.entries()) {
      const request = { seq: index + 1, type: "request", command, arguments: argumentsForFile };
      server.stdin.write(JSON.stringify(request) + "\n");
    }

    for await (const line of lines) {
      if (!line.startsWith("{")) continue;
      const response = JSON.parse(line);

      if (response.command === "projectInfo") {
        expect(response.success).toBe(true);
        expect(response.body).toMatchObject({ configFileName: join(root, "tsconfig.json") });
      }

      if (response.command === "semanticDiagnosticsSync") {
        expect(response.success).toBe(true);
        expect(response.body).toContainEqual(expect.objectContaining({ code }));

        return;
      }
    }

    throw new Error("The workspace TypeScript server returned no semantic diagnostics response.");
  } finally {
    lines.close();
    server.kill();
  }
}

describe("Rule: The check sees every error the editor shows", () => {
  it("a type error the editor shows in `src/orders/framework/orders.composition.ts` makes the check `failed`", async () => {
    const root = mkdtempSync(join(tmpdir(), "editor-type-check-"));
    const { scripts } = JSON.parse(readFileSync(join(repository, "package.json"), "utf8"));
    const settings = JSON.parse(readFileSync(join(repository, ".vscode/settings.json"), "utf8"));

    try {
      write(root, source, 'export const orderCount: number = "unavailable";\n');
      write(root, "tsconfig.json", JSON.stringify({ extends: join(repository, "tsconfig.json"), include: ["src"] }));
      write(root, "package.json", JSON.stringify({ type: "module", scripts }));
      write(root, "pnpm-workspace.yaml", "verifyDepsBeforeRun: false\n");

      mkdirSync(join(root, "node_modules/.bin"), { recursive: true });
      for (const link of ["typescript", "@types", ".bin/tsc"]) {
        symlinkSync(join(repository, "node_modules", link), join(root, "node_modules", link));
      }

      await expectEditorDiagnostic(root, settings["typescript.tsdk"], 2322);

      const result = spawnSync("pnpm", ["run", "check"], {
        cwd: root, encoding: "utf8", timeout: 30_000, env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0" },
      });
      const output = result.stdout + result.stderr;
      expect(result.status, output).toBe(2);
      expect(output).toContain(source);
      expect(output).toContain("error TS2322");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
