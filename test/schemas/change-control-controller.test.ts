import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { AuthorizeWriteUseCase } from "../../factory/change-control/application/use-cases/authorize-write.use-case.ts";
import { ChangeControlController } from "../../factory/change-control/framework/controllers/change-control.controller.ts";
import { BaseController, type CliRequest } from "../../factory/shared/framework/router/index.ts";

const plant = {
  readPlant: async () => ({
    lines: [{ name: "", folder: ".", roots: ["src"], acceptance: "test/acceptance" }],
    root: "/project",
    protectedAreas: [],
    restrictedAreas: [],
  }),
  readCommitPlaces: async () => ({ scratch: [], standard: [], committable: [] }),
  changeDeclaration: () => undefined,
  projectPath: (file: string) => file,
};

BaseController.register({
  products: {
    projectProducts: async (root: string) => {
      if (root.includes("unreadable-")) throw new Error("factory.config.ts could not be read");

      return [{ name: "", root: ".", config: { acceptance: "test/acceptance" } }];
    },
    legacyProducts: async (root: string) => root === "/migration" ? [{ name: "api-legacy", root: "apps/api-legacy" }] : [],
    readProjectConfig: async () => undefined,
    productRoots: () => ["src"],
  },
  buildingWorkOrders: async () => [],
});

const request = (path: string): CliRequest => ({ command: "write authorize", args: [path], input: {}, workingDirectory: "/project" });

describe("the change-control controller", () => {
  it.each([
    ["src/orders/order.entity.ts", "refused"],
    ["README.md", undefined],
  ])("keeps the use case's decision on %s in its result", async (path, failure) => {
    const direct = await new AuthorizeWriteUseCase(plant).execute([path]);
    const result = await ChangeControlController.authorizeWrite(request(path));

    expect(result.failure?.kind).toBe(failure);
    expect(result.warnings ?? []).toEqual(direct.refusals.map(({ reason }) => reason));
  });
});

it("adds legacy folders to the write guard", async () => {
  const result = await ChangeControlController.authorizeWrite({ ...request("apps/api-legacy/config.json"), workingDirectory: "/migration" });

  expect(result.failure?.kind).toBe("refused");
  expect(result.warnings?.[0]).toContain("api-legacy is legacy");
});

describe("the commit guard's controller", () => {
  const roots: string[] = [];

  afterEach(() => {
    for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
  });

  const git = (cwd: string, ...args: string[]) => {
    const ran = spawnSync("git", ["-c", "user.email=agent@example.com", "-c", "user.name=agent", "-c", "commit.gpgsign=false", ...args], { cwd, encoding: "utf8" });
    expect(ran.status, ran.stderr).toBe(0);
  };

  const write = (root: string, path: string, body = "x\n") => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), body);
  };

  const project = (prefix: string) => {
    const root = mkdtempSync(join(tmpdir(), prefix));
    roots.push(root);
    git(root, "init", "-q", "-b", "main");
    write(root, "openspec/config.yaml", "schema: spec-plan\n");
    write(root, "src/orders/order.ts");
    git(root, "add", "-A");
    git(root, "commit", "-q", "-m", "init");

    return root;
  };

  const commit = (cwd: string, command: string, projectDirectory?: string): CliRequest =>
    ({ command: "commit authorize", args: [], input: { cwd, tool_input: { command } }, workingDirectory: cwd, projectDirectory });

  // Spec factory/change-control/authorize-commit: the files are judged by the project that holds the repository the command commits in.
  it("judges a commit in a worktree by the worktree's changes, not by the project directory the session started in", async () => {
    const main = project("main-");
    const worktree = `${main}-worktree`;
    roots.push(worktree);
    git(main, "worktree", "add", "-q", worktree, "-b", "feature");
    write(worktree, "openspec/changes/new-change/.openspec.yaml", "schema: spec-plan\n");
    write(worktree, "openspec/changes/new-change/plan.md", "# plan\n");

    const result = await ChangeControlController.authorizeCommit(commit(worktree, "git add openspec/changes/new-change && git commit -m plan", main));

    expect(result.warnings ?? []).toEqual([]);
  });

  // Spec factory/change-control/authorize-commit: a guard that cannot judge refuses, so the agent's command never runs unjudged.
  it("refuses a commit it fails to judge, with the error", async () => {
    const root = project("unreadable-");
    write(root, "notes.png", "png\n");

    const result = await ChangeControlController.authorizeCommit(commit(root, "git add -A && git commit -m x"));

    expect(result.failure?.kind).toBe("refused");
    expect(result.warnings?.[0]).toContain("could not judge");
    expect(result.warnings?.[0]).toContain("factory.config.ts could not be read");
  });
});
