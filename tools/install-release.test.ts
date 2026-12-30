import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

/** The release workflow installs the release it just published in this repository. */
const SCRIPT = fileURLToPath(new URL("../.github/scripts/install-release.sh", import.meta.url));

const folders: string[] = [];

afterEach(() => {
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true });
});

const scratch = (): string => {
  const folder = mkdtempSync(join(tmpdir(), "install-release-"));

  folders.push(folder);

  return folder;
};

const git = (cwd: string, ...args: string[]): string => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();

/** A repository at `version` whose apm.yml installs `pinned`, a remote holding `published`, and logging fakes of apm and pnpm. `setup` is what setup reports, when it ends with status 1. */
const repository = (version: string, pinned: string, published: string[], setup = "") => {
  const remote = scratch();
  const root = scratch();
  const bin = scratch();
  const log = join(bin, "calls.log");

  git(remote, "init", "--quiet", "--bare", "--initial-branch=main");
  git(root, "init", "--quiet", "--initial-branch=main");
  git(root, "config", "user.email", "bot@example.com");
  git(root, "config", "user.name", "bot");
  writeFileSync(join(root, "package.json"), JSON.stringify({
    name: "factory",
    version,
    devDependencies: { factory: `file:.claude/skills/setup/assets/factory-${pinned}.tgz`, vitest: "5.0.5" },
  }));
  writeFileSync(join(root, "apm.yml"), `dependencies:\n  apm:\n  - aquine-kujaruk/openspec-schemas/backend#packages-v${pinned}\n`);
  for (const file of ["apm.lock.yaml", "AGENTS.md", "pnpm-lock.yaml", ".claude/settings.json", ".agents/skills/setup/SKILL.md", ".codex/hooks.json"]) {
    mkdirSync(join(root, file, ".."), { recursive: true });
    writeFileSync(join(root, file), `${file} at ${pinned}\n`);
  }
  git(root, "add", ".");
  git(root, "commit", "--quiet", "-m", "chore: seed");
  git(root, "remote", "add", "origin", remote);
  git(root, "push", "--quiet", "origin", "main");

  for (const tag of published) {
    git(root, "tag", tag);
    git(root, "push", "--quiet", "origin", tag);
  }

  const report = join(bin, "report.txt");
  writeFileSync(report, setup);
  const reported = (tool: string) => tool === "pnpm" && setup ? `if [ "$4" = inspect ]; then cat "${report}"; exit 1; fi\n` : "";

  for (const tool of ["apm", "pnpm"]) {
    const requireWritableLockfile = tool === "pnpm"
      ? 'if [ "$1" = install ] && [ "$pnpm_config_frozen_lockfile" != false ]; then exit 1; fi\n'
      : "";
    writeFileSync(join(bin, tool), `#!/bin/sh\n${requireWritableLockfile}echo "${tool} $*" >> "${log}"\n${reported(tool)}`);
    chmodSync(join(bin, tool), 0o755);
  }

  const run = () => spawnSync("bash", [SCRIPT], {
    cwd: root, encoding: "utf8", env: { ...process.env, CI: "true", PATH: `${bin}:${process.env.PATH}` },
  });

  const calls = (): string[] => {
    try {
      return readFileSync(log, "utf8").trim().split("\n");
    } catch {
      return [];
    }
  };

  return { root, remote, run, calls };
};

describe("the release workflow installs the release it published", () => {
  it("points apm.yml at the new release, installs it, pins it and commits to main", () => {
    const { root, remote, run, calls } = repository("1.1.0", "1.0.0", ["packages-v1.1.0"]);
    const result = run();

    expect(result.status, result.stderr).toBe(0);
    expect(readFileSync(join(root, "apm.yml"), "utf8")).toContain("backend#packages-v1.1.0");
    expect(JSON.parse(readFileSync(join(root, "package.json"), "utf8")).devDependencies).toEqual({
      factory: "file:.claude/skills/setup/assets/factory-1.1.0.tgz",
      vitest: "5.0.5",
    });
    expect(calls()).toEqual([
      "apm install --force",
      "apm compile",
      "pnpm install",
      "pnpm exec factory equipment inspect --fix",
    ]);
    expect(git(remote, "log", "-1", "--format=%s", "main")).toBe("chore(deps): install factory 1.1.0 [skip ci]");
  });

  it("removes the schema folders gauge make emitted, keeping links, before linking the installed schemas", () => {
    const { root, run, calls } = repository("1.1.0", "1.0.0", ["packages-v1.1.0"]);
    const schemas = join(root, "openspec/schemas");

    mkdirSync(join(schemas, "clean-cli"), { recursive: true });
    writeFileSync(join(schemas, "clean-cli/schema.yaml"), "emitted\n");
    symlinkSync(root, join(schemas, "spec-plan"));

    const result = run();

    expect(result.status, result.stderr).toBe(0);
    expect(existsSync(join(schemas, "clean-cli"))).toBe(false);
    expect(lstatSync(join(schemas, "spec-plan")).isSymbolicLink()).toBe(true);
    expect(calls().at(-1)).toBe("pnpm exec factory equipment inspect --fix");
  });

  const KEY = "missing: the key of the decision model — `OPEN_CODE_API_KEY` is in neither the environment nor `.env`\n";

  it("commits the installation when the key of the decision model, which the workflow has not, is all that setup reports", () => {
    const { remote, run } = repository("1.1.0", "1.0.0", ["packages-v1.1.0"], `${KEY}note: a note\n`);
    const result = run();

    expect(result.status, result.stdout + result.stderr).toBe(0);
    expect(result.stdout).toContain(KEY);
    expect(git(remote, "log", "-1", "--format=%s", "main")).toBe("chore(deps): install factory 1.1.0 [skip ci]");
  });

  it.each([
    ["beside the key", `${KEY}missing: a schema link — it leads nowhere\n`],
    ["with the key at hand", "drift: the pinned command — another version\n"],
    ["without a word of the key", "the command broke\n"],
  ])("stops when setup reports another thing, %s", (_what, setup) => {
    const { remote, run } = repository("1.1.0", "1.0.0", ["packages-v1.1.0"], setup);
    const result = run();

    expect(result.status).toBe(1);
    expect(result.stdout).toContain(setup.trim());
    expect(git(remote, "log", "-1", "--format=%s", "main")).toBe("chore: seed");
  });

  it("does nothing when apm.yml already installs the version", () => {
    const { run, calls, remote } = repository("1.0.0", "1.0.0", ["packages-v1.0.0"]);

    expect(run().status).toBe(0);
    expect(calls()).toEqual([]);
    expect(git(remote, "log", "-1", "--format=%s", "main")).toBe("chore: seed");
  });

  it("does nothing when no package was published for the version", () => {
    const { run, calls } = repository("1.1.0", "1.0.0", []);

    expect(run().status).toBe(0);
    expect(calls()).toEqual([]);
  });
});
