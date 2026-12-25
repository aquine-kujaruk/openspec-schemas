import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { GateAdapter } from "../../../factory/change-control/infrastructure/adapters/gate.adapter.ts";
import { PACKAGE_ROOT } from "../../../factory/shared/infrastructure/adapters/process.adapter.ts";
import { installStandInFactory, STAND_IN_REFUSAL, write } from "../../schemas/support/factory-fixtures.ts";

const roots: string[] = [];

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

const folder = (...files: string[]) => {
  const root = mkdtempSync(join(tmpdir(), "gate-"));
  roots.push(root);
  for (const file of files) write(root, file, "x\n");

  return root;
};

const { version } = JSON.parse(readFileSync(join(PACKAGE_ROOT, "package.json"), "utf8")) as { version: string };
const gate = new GateAdapter();

// Spec factory/change-control/authorize-write: a path's project is the nearest folder above it that holds openspec/ with factory.config.ts or an installed factory.
describe("the project a path stands in", () => {
  it("is the folder that holds openspec/ and factory.config.ts, for a file that does not exist yet", () => {
    const root = folder("openspec/config.yaml", "factory.config.ts");

    expect(gate.plantOf(join(root, "apps/api/src/orders/new.entity.ts"))).toBe(root);
  });

  it("is the folder that holds openspec/ and an installed factory", () => {
    const root = folder("openspec/config.yaml");
    installStandInFactory(root, "0.0.1", 0);

    expect(gate.plantOf(join(root, "README.md"))).toBe(root);
  });

  it("is the nearest one, when a checkout sits inside another", () => {
    const outer = folder("openspec/config.yaml", "factory.config.ts", "worktrees/change/openspec/config.yaml", "worktrees/change/factory.config.ts");

    expect(gate.plantOf(join(outer, "worktrees/change/src/orders/order.ts"))).toBe(join(outer, "worktrees/change"));
    expect(gate.plantOf(join(outer, "src/orders/order.ts"))).toBe(outer);
  });

  it.each([
    ["a folder with openspec/ alone", ["openspec/config.yaml"]],
    ["a folder with factory.config.ts alone", ["factory.config.ts"]],
    ["a folder of no project", []],
  ])("is none in %s", (_name, files) => {
    expect(gate.plantOf(join(folder(...files), "src/orders/order.ts"))).toBeUndefined();
  });
});

// Spec factory/change-control/authorize-write: the factory installed in the path's project judges when it is another version.
describe("what the factory installed in a project answers", () => {
  const asked = (root: string) => JSON.parse(readFileSync(join(root, "asked.json"), "utf8")) as { args: string[]; project: string | null };

  it("is nothing when the project installs none", () => {
    expect(gate.judge(folder("openspec/config.yaml", "factory.config.ts"), ["README.md"])).toBeUndefined();
  });

  it("is nothing when it is this version, and it is not run", () => {
    const root = folder("openspec/config.yaml");
    installStandInFactory(root, version, 2);

    expect(gate.judge(root, ["README.md"])).toBeUndefined();
    expect(existsSync(join(root, "asked.json"))).toBe(false);
  });

  it("is its refusal when another version refuses, asked in its own project and with the paths", () => {
    const root = folder("openspec/config.yaml");
    installStandInFactory(root, "0.0.1", 2);
    const file = join(root, "README.md");
    const before = process.env.CLAUDE_PROJECT_DIR;
    process.env.CLAUDE_PROJECT_DIR = "/the/checkout/the/session/started/in";

    try {
      expect(gate.judge(root, [file])).toEqual({ refusals: [STAND_IN_REFUSAL] });
    } finally {
      if (before === undefined) delete process.env.CLAUDE_PROJECT_DIR;
      else process.env.CLAUDE_PROJECT_DIR = before;
    }

    expect(asked(root)).toEqual({ args: ["write", "authorize", file], project: null });
  });

  it("is no refusal when another version allows", () => {
    const root = folder("openspec/config.yaml");
    installStandInFactory(root, "0.0.1", 0);

    expect(gate.judge(root, [join(root, "src/orders/order.ts")])).toEqual({ refusals: [] });
  });

  it("is nothing when another version fails, so that the write is judged by the factory that started", () => {
    const root = folder("openspec/config.yaml");
    installStandInFactory(root, "0.0.1", 1);

    expect(gate.judge(root, [join(root, "README.md")])).toBeUndefined();
    expect(existsSync(join(root, "asked.json"))).toBe(true);
  });

  it("is nothing when the installed manifest cannot be read", () => {
    const root = folder("openspec/config.yaml");
    write(root, "node_modules/factory/package.json", "{ not json");

    expect(gate.judge(root, [join(root, "README.md")])).toBeUndefined();
  });
});
