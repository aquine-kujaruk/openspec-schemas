import { describe, expect, it } from "vitest";
import { GitCommandValueObject } from "../../../../domain/value-objects/git-command.value-object.ts";

const MESSAGE = `git add src/orders/b.ts && git commit -m "$(cat <<'EOF'
fix(orders): keep 1) the order

Co-Authored-By: Agent <agent@example.com>
EOF
)"`;

describe("GitCommandValueObject", () => {
  it.each([
    "git status",
    "pnpm run check",
    "echo git commit",
    "cat > src/orders/release.sh <<'EOF'\ngit add -A\ngit commit -m release\nEOF",
    "cat > release.sh <<EOF\ngit add -A\ngit push\nEOF",
  ])("finds no commit or push in %s", (command) => {
    expect(GitCommandValueObject.of(command).actions).toEqual([]);
  });

  it.each([
    ["git add -A && git commit -m x", ["commit"], [{ args: ["-A"] }]],
    ["git commit --amend", ["commit"], []],
    ['git commit -m "a && b"', ["commit"], []],
    ["git -c user.name=x commit -m x", ["commit"], []],
    ["git stage . && git commit -m x", ["commit"], [{ args: ["."] }]],
    ["git commit -m x && git push", ["commit", "push"], []],
    ["bash -lc 'git add -A && git commit -m x'", ["commit"], [{ args: ["-A"] }]],
    ["bash -o pipefail -c 'git add -A && git commit -m x'", ["commit"], [{ args: ["-A"] }]],
    ["bash -e -c 'git push'", ["push"], []],
    ["eval 'git add -A && git commit -m x'", ["commit"], [{ args: ["-A"] }]],
    ["sudo git push", ["push"], []],
    ["timeout 60 git add -A && nice -n 5 git commit -m x", ["commit"], [{ args: ["-A"] }]],
    ["env -i FOO=1 git commit -m x", ["commit"], []],
    ["bash <<'EOF'\ngit add -A\ngit commit -m release\nEOF", ["commit"], [{ args: ["-A"] }]],
    [MESSAGE, ["commit"], [{ args: ["src/orders/b.ts"] }]],
    ['git add src/a.ts && git commit -m x && echo "git done"', ["commit"], [{ args: ["src/a.ts"] }]],
  ])("reads %s", (command, actions, additions) => {
    const read = GitCommandValueObject.of(command);

    expect(read.actions).toEqual(actions);
    expect(read.additions).toEqual(additions);
    expect(read.uncertain).toBe(false);
    expect(read.unreadable).toBeUndefined();
  });

  it.each([
    ['git commit -m "feat: orders" --trailer "Factory-Attests: api app-domain billing rules=3"', ["trailer"]],
    ['git commit -m "feat: orders" --trailer="Factory-Stage=add-orders 2"', ["trailer"]],
    ["git commit -F - <<'EOF'\nfeat: orders\n\nFactory-Tree: 9c1f\nEOF", ["trailer"]],
    ['git commit -m "$(cat <<\'EOF\'\nfeat: orders\n\nFactory-Tree: 9c1f\nEOF\n)"', ["trailer"]],
    ["git commit -am 'x\n\nFactory-Node: 22'", ["trailer"]],
    ["git commit --no-verify -m x", ["hooks"]],
    ["git commit -anm x", ["hooks"]],
    ["git commit -m -n", []],
    ["git commit -m 'docs: what Factory-Stage means'", []],
    ["git push --no-verify", []],
    ["git log --grep Factory-Stage:", []],
  ])("finds what an agent may not write in %s", (command, breaches) => {
    expect(GitCommandValueObject.of(command).breaches).toEqual(breaches);
  });

  it("skips leading assignments and reads the directory of git -C", () => {
    const read = GitCommandValueObject.of("FOO=1 git -C apps/web push");

    expect(read.actions).toEqual(["push"]);
    expect(read.directory).toBe("apps/web");
  });

  it("reads the local branch of a push refspec, and every branch for one it cannot read", () => {
    expect(GitCommandValueObject.of("git push origin feature:main").pushed).toEqual(["feature"]);
    expect(GitCommandValueObject.of("git push --all origin").pushed).toEqual(["--branches"]);
    expect(GitCommandValueObject.of("git push origin $(git branch --show-current)").pushed).toEqual(["--branches"]);
  });

  it.each([
    "git ls-files -o | xargs git add && git commit -m x",
    "git add $(cat list) && git commit -m x",
    "git add `cat list` && git commit -m x",
    "git add $FILES && git commit -m x",
    "find . -name '*.ts' -exec git add {} + && git commit -m x",
  ])("cannot tell what %s stages", (command) => {
    expect(GitCommandValueObject.of(command).uncertain).toBe(true);
  });

  it("does not doubt what a commit stages for a substitution in its message", () => {
    expect(GitCommandValueObject.of('git commit -m "$(cat message.txt)"').uncertain).toBe(false);
  });

  it.each([
    ["cd ../other && git commit -m x", "../other"],
    ["pnpm test && cd ../other && git add -A && git commit -m x", "../other"],
    ["cd apps && cd web && git commit -m x", "apps/web"],
    ["cd ~/repo && git commit -m x", "~/repo"],
    ["git -C src commit -m x", "src"],
    ["git -C src -C orders commit -m x", "src/orders"],
    ["git -C src add -A :/ && git -C src commit -m x", "src"],
    ["cd a && git -C b add x && git -C b commit -m x", "a/b"],
    ["(cd sub && git add x) && git commit -m x", undefined],
  ])("reads the directory %s commits in", (command, directory) => {
    const read = GitCommandValueObject.of(command);

    expect(read.directory).toBe(directory);
    expect(read.unreadable).toBeUndefined();
  });

  it("gives each git add the directory it runs in", () => {
    expect(GitCommandValueObject.of("git -C src add -A :/ && git commit -m x").additions).toEqual([{ args: ["-A", ":/"], directory: "src" }]);
    expect(GitCommandValueObject.of("(cd sub && git add x) && git commit -m x").additions).toEqual([{ args: ["x"], directory: "sub" }]);
  });

  it.each([
    'cd "$WT" && git add -A && git commit -m x',
    'cd "$(git rev-parse --show-toplevel)" && git add -A && git commit -m x',
    "cd - && git push",
    "git -C $DIR commit -m x",
    "git -C apps/web commit -m x && git -C apps/api push",
    "git --git-dir=../o/.git --work-tree=../o commit -m x",
    "GIT_DIR=../o/.git git commit -m x",
    "export GIT_WORK_TREE=../o && git commit -m x",
  ])("cannot tell which repository %s works in", (command) => {
    const read = GitCommandValueObject.of(command);

    expect(read.unreadable).toBeDefined();
    expect(read.refusal(command)?.reason).toContain("Never bypass this guard.");
  });

  it("leaves a directory it cannot read alone when the command neither commits nor pushes", () => {
    expect(GitCommandValueObject.of('cd "$WT" && git status').unreadable).toBeUndefined();
  });

  it("names the subcommands that may be aliases, and reads them once given the aliases", () => {
    expect(GitCommandValueObject.of("git ci -m x").aliases).toEqual(["ci"]);
    expect(GitCommandValueObject.of("git ci -m x", { "ci": "commit -v" }).actions).toEqual(["commit"]);
    expect(GitCommandValueObject.of("git ship", { ship: "!git add -A && git push" }).actions).toEqual(["push"]);
    expect(GitCommandValueObject.of("git st", { "st": "status" }).actions).toEqual([]);
  });

  it("leaves redirections out of the arguments of git add", () => {
    expect(GitCommandValueObject.of("git add src 2>/dev/null && git commit -m x 2>&1 >&2 &>/dev/null").additions).toEqual([{ args: ["src"] }]);
  });
});
