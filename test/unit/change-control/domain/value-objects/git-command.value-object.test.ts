import { describe, expect, it } from "vitest";
import { GitCommandValueObject } from "../../../../../factory/change-control/domain/value-objects/git-command.value-object.ts";

describe("GitCommandValueObject", () => {
  it.each(["git status", "pnpm run check", "echo git commit"])("finds no commit or push in %s", (command) => {
    expect(GitCommandValueObject.of(command).actions).toEqual([]);
  });

  it.each([
    ["git add -A && git commit -m x", ["commit"], [["-A"]]],
    ["git commit --amend", ["commit"], []],
    ['git commit -m "a && b"', ["commit"], []],
    ["git -c user.name=x commit -m x", ["commit"], []],
    ["git stage . && git commit -m x", ["commit"], [["."]]],
    ["git commit -m x && git push", ["commit", "push"], []],
    ["bash -lc 'git add -A && git commit -m x'", ["commit"], [["-A"]]],
  ])("reads %s", (command, actions, additions) => {
    const read = GitCommandValueObject.of(command);

    expect(read.actions).toEqual(actions);
    expect(read.additions).toEqual(additions);
    expect(read.uncertain).toBe(false);
  });

  it("reads Codex's array form through its script", () => {
    const read = GitCommandValueObject.of(["bash", "-lc", "git add -A && git commit -m x"]);

    expect(read.actions).toEqual(["commit"]);
    expect(read.additions).toEqual([["-A"]]);
  });

  it("skips leading assignments and reads the directory of git -C", () => {
    const read = GitCommandValueObject.of("FOO=1 git -C apps/web push");

    expect(read.actions).toEqual(["push"]);
    expect(read.directory).toBe("apps/web");
  });

  it("reads the local branch of a push refspec", () => {
    expect(GitCommandValueObject.of("git push origin feature:main").pushed).toEqual(["feature"]);
    expect(GitCommandValueObject.of("git push --all origin").pushed).toEqual(["--branches"]);
  });

  it.each([
    "git ls-files -o | xargs git add && git commit -m x",
    "git add $(cat list) && git commit -m x",
    "git add `cat list` && git commit -m x",
  ])("cannot tell what %s stages", (command) => {
    expect(GitCommandValueObject.of(command).uncertain).toBe(true);
  });

  it("reads the directory of a leading cd", () => {
    expect(GitCommandValueObject.of("cd ../other && git commit -m x").directory).toBe("../other");
  });

  it("leaves redirections out of the arguments of git add", () => {
    expect(GitCommandValueObject.of("git add src 2>/dev/null && git commit -m x 2>&1").additions).toEqual([["src"]]);
  });
});
