import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { HistoryAdapter } from "../../../factory/change-control/infrastructure/adapters/history.adapter.ts";
import { HistoryRepositoryImplementation } from "../../../factory/change-control/infrastructure/repository-implementations/history.repository-implementation.ts";
import { GitCommandValueObject } from "../../../factory/change-control/domain/value-objects/git-command.value-object.ts";

const roots: string[] = [];

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

const git = (cwd: string, ...args: string[]) => {
  const ran = spawnSync("git", ["-c", "user.email=agent@example.com", "-c", "user.name=agent", "-c", "commit.gpgsign=false", ...args], { cwd, encoding: "utf8" });
  expect(ran.status, ran.stderr).toBe(0);

  return ran.stdout;
};

const write = (root: string, path: string, body = "x\n") => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), body);
};

const scratch = (name: string) => {
  const root = mkdtempSync(join(tmpdir(), `history-${name}-`));
  roots.push(root);

  return root;
};

/** A repository with one pushed commit holding `src/tracked.ts` and an ignore file for `*.log` and `.env`. */
const repository = () => {
  const remote = scratch("remote");
  git(remote, "init", "-q", "--bare");
  const root = scratch("clone");
  git(root, "init", "-q", "-b", "main");
  write(root, ".gitignore", "*.log\n.env\n");
  write(root, "src/tracked.ts");
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", "init");
  git(root, "remote", "add", "origin", remote);
  git(root, "push", "-q", "-u", "origin", "main");

  return root;
};

const paths = (files: Array<{ path: string; forced: boolean }> | undefined) => files?.map(({ path, forced }) => forced ? `${path} (forced)` : path).sort();

describe("HistoryAdapter", () => {
  it("lists a staged new file and never a modified tracked one", () => {
    const root = repository();
    write(root, "src/tracked.ts", "changed\n");
    write(root, "src/new.ts");
    git(root, "add", "-A");

    expect(paths(new HistoryAdapter(root).stagedAdditions())).toEqual(["src/new.ts"]);
  });

  it("lists what git add -A would add, leaving tracked and ignored files out", () => {
    const root = repository();
    write(root, "src/tracked.ts", "changed\n");
    write(root, "notes/stray.md");
    write(root, "debug.log");

    expect(paths(new HistoryAdapter(root).dryRunAdditions(["-A"]))).toEqual(["notes/stray.md"]);
    expect(paths(new HistoryAdapter(root).untrackedFiles())).toEqual(["notes/stray.md"]);
  });

  it("marks an ignored file added by force, by the command or staged earlier", () => {
    const root = repository();
    write(root, ".env", "SECRET=1\n");
    write(root, "src/generated/client.log");

    expect(paths(new HistoryAdapter(root).dryRunAdditions(["-f", ".env"]))).toEqual([".env (forced)"]);
    git(root, "add", "-f", "src/generated/client.log");
    expect(paths(new HistoryAdapter(root).stagedAdditions())).toEqual(["src/generated/client.log (forced)"]);
  });

  it("cannot tell what a dry run that fails for another reason would add", () => {
    expect(new HistoryAdapter(repository()).dryRunAdditions(["no/such/path"])).toBeUndefined();
  });

  it("lists every file the unpushed commits add on a branch without upstream, even one a later commit deletes", () => {
    const root = repository();
    git(root, "checkout", "-q", "-b", "feature");
    write(root, "src/orders.ts");
    write(root, ".playwright-cli/console.log", "log\n");
    git(root, "add", "-A", "-f");
    git(root, "commit", "-q", "-m", "add");
    git(root, "rm", "-q", ".playwright-cli/console.log");
    git(root, "commit", "-q", "-m", "remove");
    expect(spawnSync("git", ["rev-parse", "--verify", "-q", "refs/remotes/origin/HEAD"], { cwd: root }).status).not.toBe(0);

    expect(paths(new HistoryAdapter(root).unpushedAdditions([]))).toEqual([".playwright-cli/console.log (forced)", "src/orders.ts"]);
  });

  it("judges the branch a push names besides HEAD", () => {
    const root = repository();
    git(root, "checkout", "-q", "-b", "other");
    write(root, "notes/other.md");
    git(root, "add", "-A");
    git(root, "commit", "-q", "-m", "other");
    git(root, "checkout", "-q", "main");

    expect(paths(new HistoryAdapter(root).unpushedAdditions([]))).toEqual([]);
    expect(paths(new HistoryAdapter(root).unpushedAdditions(["other"]))).toEqual(["notes/other.md"]);
    expect(paths(new HistoryAdapter(root).unpushedAdditions(["--branches"]))).toEqual(["notes/other.md"]);
  });

  it("reads nothing outside a repository", () => {
    const outside = scratch("outside");

    expect(new HistoryAdapter(outside).stagedAdditions()).toEqual([]);
    expect(new HistoryAdapter(outside).unpushedAdditions([])).toEqual([]);
  });

  it("combines the files of a command that adds, commits and pushes, in the directory it names", async () => {
    const root = repository();
    write(root, "src/new.ts");
    write(root, "notes/stray.md");
    const history = new HistoryRepositoryImplementation(new HistoryAdapter(dirname(root)));
    const command = GitCommandValueObject.of(`cd ${root.split("/").at(-1)} && git add src && git commit -m x && git push`);

    expect(paths(await history.incomingFiles(command))).toEqual(["src/new.ts"]);
    expect(paths(await history.incomingFiles(GitCommandValueObject.of(`git -C ${root} add $(cat list) && git -C ${root} commit -m x`)))).toEqual(["notes/stray.md", "src/new.ts"]);
  });
});
