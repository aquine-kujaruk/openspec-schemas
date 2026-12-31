import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, realpathSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, onTestFinished } from "vitest";
import { FactoryStateAdapter } from "../../../shared/infrastructure/adapters/factory-state.adapter.ts";
import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import { ClosingCommitAdapter } from "../../infrastructure/adapters/closing-commit.adapter.ts";

const RAN = { rules: "9.0.0", node: "24" };
const CLOSES = { change: "add-orders", phase: 1, title: "Pay" };
const ATTESTS = [{ subject: { module: "billing", name: "app-domain" }, passed: [{ check: "unit", count: 2 }] }];

/** A repository in a temporary folder with one commit, and the adapter over it. */
const checkout = ({ started = true } = {}) => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "closing-commit-")));

  onTestFinished(() => {
    rmSync(root, { recursive: true, force: true });
    rmSync(join(new FactoryStateAdapter().certificatesOf(root), ".."), { recursive: true, force: true });
  });

  const git = (...args: string[]) => {
    const { status, stdout, stderr } = spawnSync("git", args, { cwd: root, encoding: "utf8" });
    expect(status, stderr).toBe(0);

    return stdout.trim();
  };

  const write = (path: string, text: string) => writeFileSync(join(root, path), text);
  const open = () => new ClosingCommitAdapter(root, { refusedOf: async (files) => files, routeOf: async () => undefined, markClosed: async () => "none" });

  if (started) {
    git("init", "--quiet", "--initial-branch=main");
    git("config", "user.name", "test");
    git("config", "user.email", "test@example.com");
    write(".gitignore", "node_modules\n");
    write("kept.ts", "1\n");
    write("gone.ts", "1\n");
    git("add", "--all");
    git("commit", "--quiet", "-m", "base");
  }

  return { root, git, write, open };
};

it("sees in the tree of the checkout what was never added, and leaves what is staged as it was", () => {
  const { git, write, open } = checkout();
  const base = open().checkoutTree()!;
  expect(base).toBe(git("rev-parse", "HEAD^{tree}"));

  write("new.ts", "1\n");
  write("kept.ts", "2\n");
  git("add", "kept.ts");
  const tree = open().checkoutTree()!;

  expect(open().changed(base, tree)?.sort()).toEqual(["kept.ts", "new.ts"]);
  expect(open().uncommitted().sort()).toEqual(["kept.ts", "new.ts"]);
  expect(git("diff", "--cached", "--name-only")).toBe("kept.ts");
});

it("names a deleted file among the ones that changed, and both names of a moved one", () => {
  const { root, git, open } = checkout();
  const base = git("rev-parse", "HEAD");
  unlinkSync(join(root, "gone.ts"));
  git("mv", "kept.ts", "moved [1].ts");

  expect(open().changed(base, open().checkoutTree()!)?.sort()).toEqual(["gone.ts", "kept.ts", "moved [1].ts"]);
  expect(open().changed("0000000000000000000000000000000000000000", base)).toBeUndefined();
});

it("commits the files it is given and reads the commit back", () => {
  const { root, git, write, open } = checkout();
  unlinkSync(join(root, "gone.ts"));
  write("new [1].ts", "1\n");
  const adapter = open();
  expect(adapter.attesting()).toEqual([]);
  const tree = adapter.checkoutTree()!;
  const written = adapter.commit({ closes: CLOSES, attests: ATTESTS, ...RAN, tree }, adapter.uncommitted());

  expect(written).toEqual({ id: git("rev-parse", "HEAD"), tree });
  expect(adapter.uncommitted()).toEqual([]);
  expect(adapter.attesting()).toEqual([{ id: written.id, closes: CLOSES, attests: ATTESTS, ...RAN }]);
  expect(git("show", "--name-only", "--no-renames", "--format=", "HEAD").split("\n").sort()).toEqual(["gone.ts", "new [1].ts"]);
});

it("gives the tree of the last commit, and none before the first one", () => {
  const { git, write, open } = checkout();
  write("kept.ts", "2\n");
  expect(open().headTree()).toBe(git("rev-parse", "HEAD^{tree}"));
  expect(checkout({ started: false }).open().headTree()).toBeUndefined();
});

it("writes a commit with no file, and leaves what the person staged where it was", () => {
  const { git, write, open } = checkout();
  const tree = open().headTree()!;
  write("kept.ts", "2\n");
  git("add", "kept.ts");

  expect(open().commit({ attests: ATTESTS, ...RAN, tree }, []).tree).toBe(tree);
  expect(git("show", "--name-only", "--format=", "HEAD")).toBe("");
  expect(git("diff", "--cached", "--name-only")).toBe("kept.ts");
});

it("reads a rebased commit, over another tree than its message names, as one that closed its phase and attests nothing", () => {
  const { git, write, open } = checkout();
  git("switch", "--quiet", "-c", "change");
  write("own.ts", "1\n");
  const tree = open().checkoutTree()!;
  open().commit({ closes: CLOSES, attests: ATTESTS, ...RAN, tree }, ["own.ts"]);
  git("switch", "--quiet", "main");
  write("other.ts", "1\n");
  git("add", "--all");
  git("commit", "--quiet", "-m", "other");
  git("switch", "--quiet", "change");
  git("rebase", "--quiet", "main");

  expect(open().attesting()).toEqual([{ id: git("rev-parse", "HEAD"), closes: CLOSES, attests: [], rules: "", node: "" }]);
});

it("runs the hooks of the project, and says what one that fails printed", () => {
  const { root, open } = checkout();
  const hook = join(root, ".git/hooks/pre-commit");
  writeFileSync(hook, "#!/bin/sh\necho 'the format is wrong' >&2\nexit 1\n", { mode: 0o755 });

  expect(() => open().commit({ attests: ATTESTS, ...RAN, tree: "a1" }, [])).toThrow(new QualityException("git refused the closing commit: the format is wrong"));
});

it("compares a lockfile without the lines of a package, and a manifest without its own version", () => {
  const { git, write, open } = checkout();

  const commit = (lockfile: string, manifest: string) => {
    write("pnpm-lock.yaml", lockfile);
    write("package.json", manifest);
    git("add", "--all");
    git("commit", "--quiet", "-m", "release");

    return git("rev-parse", "HEAD");
  };

  const lockfile = (release: string, zod: string) => `  factory@file:factory-${release}.tgz:\n    version: ${release}\n  zod@${zod}:\n    version: ${zod}\n`;
  const manifest = (release: string, script: string) => `{\n  "name": "factory",\n  "version": "${release}",\n  "scripts": "${script}"\n}\n`;
  const first = commit(lockfile("9.0.0", "4.0.0"), manifest("9.0.0", "test"));
  const released = commit(lockfile("10.0.0", "4.0.0"), manifest("10.0.0", "test"));
  const updated = commit(lockfile("10.0.0", "5.0.0"), manifest("10.0.0", "check"));

  for (const path of ["pnpm-lock.yaml", "package.json"]) {
    expect(open().same(first, released, path, "factory-")).toBe(true);
    expect(open().same(released, updated, path, "factory-")).toBe(false);
    expect(open().same(first, released, path, "other")).toBe(path === "package.json");
  }
});

it("remembers what passed in the checkout, outside it", () => {
  const { root, open } = checkout();
  const kept = { tree: "a1", rules: "9.0.0", node: "24", passed: [{ check: "unit", count: 2 }] };
  expect(open().remembered()).toEqual({});
  open().remember("billing app-domain", kept);
  open().remember("whole", kept);

  expect(open().remembered()).toEqual({ "billing app-domain": kept, whole: kept });
  expect(open().uncommitted()).toEqual([]);
  writeFileSync(new FactoryStateAdapter().certificatesOf(root), "{ cut");
  expect(open().remembered()).toEqual({});
});

it("answers in a folder with no repository, where nothing is attested", () => {
  const { root, open } = checkout({ started: false });

  expect(open().checkoutTree()).toBeUndefined();
  expect(open().attesting()).toEqual([]);
  expect(existsSync(join(root, ".git"))).toBe(false);
});

it("says which release and which Node prove, and asks what it was given", async () => {
  const { open } = checkout();

  expect(open().ran()).toEqual({ rules: expect.stringMatching(/^\d+\.\d+\.\d+/), node: expect.stringMatching(/^\d+$/) });
  expect(await open().refusedOf([])).toEqual([]);
  expect(await open().refusedOf(["new.ts"])).toEqual(["new.ts"]);
  expect(await open().routeOf("add-orders")).toBeUndefined();
  expect(await open().markClosed("add-orders", 1)).toBe("none");
});
