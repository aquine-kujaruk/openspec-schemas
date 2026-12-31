import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { FileGaugeReportSchema } from "../../infrastructure/adapter-interfaces/final-inspection.adapter-interface.ts";
import { FinalInspectionAdapter } from "../../infrastructure/adapters/final-inspection.adapter.ts";
import { FinalInspectionRepositoryImplementation } from "../../infrastructure/repository-implementations/final-inspection.repository-implementation.ts";

const NAME = "add-orders";
const GAUGE = "test/acceptance/orders/list.feature.test.ts";

const RESOURCES = {
  snapshot: { name: NAME, repository: false, drawings: [], workstreams: [], procedures: [] },
  lines: [],
  findWorkstream: () => undefined,
};

describe("the final inspection repository", () => {
  it("rejects malformed assertion evidence", () => {
    const assertion = { ancestorTitles: ["Rule: Orders"], title: "Lists orders", status: "passed" };
    expect(FileGaugeReportSchema.safeParse({ testResults: [{ name: GAUGE, assertionResults: [{ ...assertion, status: true }] }] }).success).toBe(false);
  });

  it("reads the runner's report by requirement and scenario, and a suite that could not run as a failure", async () => {
    const adapter = new FinalInspectionAdapter("/plant", RESOURCES);
    const passed = { ancestorTitles: ["Feature: Orders", "Rule: Orders can be listed"], title: "lists red | green orders", status: "passed" };
    const run = { name: GAUGE, assertionResults: [passed] };
    const asked = vi.spyOn(adapter, "gauges").mockResolvedValue([run, { ...run, status: "failed" }]);
    const listed = { requirement: "Orders can be listed", scenario: "lists red | green orders", passed: true };

    expect(await new FinalInspectionRepositoryImplementation(adapter).runGauges([GAUGE])).toEqual([
      { name: GAUGE, assertions: [listed] },
      { name: GAUGE, assertions: [listed, { requirement: "", scenario: "Vitest suite execution", passed: false }] },
    ]);

    expect(asked).toHaveBeenCalledWith([GAUGE]);
  });

  it("lists both names of a renamed file and omits a file only committed on main", async () => {
    const root = mkdtempSync(join(tmpdir(), "changed-paths-"));
    const git = (...args: string[]) => expect(spawnSync("git", args, { cwd: root, encoding: "utf8" }).status).toBe(0);

    const commit = (file: string) => {
      writeFileSync(join(root, file), `export const ${file.replace(/\W/g, "")} = 1;\n`);
      git("add", file);
      git("commit", "--quiet", "-m", file);
    };

    try {
      git("init", "--quiet", "--initial-branch=main");
      git("config", "user.email", "bot@example.com");
      git("config", "user.name", "bot");
      commit("base.ts");
      git("switch", "--quiet", "-c", "change/add-orders");
      commit("branch.ts");
      git("mv", "base.ts", "renamed.ts");
      git("commit", "--quiet", "-m", "Rename the base file");
      git("switch", "--quiet", "main");
      commit("main-only.ts");
      git("switch", "--quiet", "change/add-orders");
      writeFileSync(join(root, "untracked.ts"), "export const untracked = 1;\n");

      const adapter = new FinalInspectionAdapter(root, RESOURCES);

      const inspections = new FinalInspectionRepositoryImplementation(adapter);

      expect((await inspections.changedPaths())?.sort()).toEqual(["base.ts", "branch.ts", "renamed.ts", "untracked.ts"]);
      expect((await inspections.knownPaths())?.sort()).toEqual(["base.ts", "branch.ts", "renamed.ts"]);

      // A clone of the branch: `main` is only the one of its remote.
      git("update-ref", "refs/remotes/origin/main", "main");
      git("branch", "--quiet", "-D", "main");
      expect((await inspections.changedPaths())?.sort()).toEqual(["base.ts", "branch.ts", "renamed.ts", "untracked.ts"]);
      git("update-ref", "-d", "refs/remotes/origin/main");
      expect(await inspections.changedPaths()).toBeUndefined();
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("names a path git ignores and not a tracked one, and the paths that exist", async () => {
    const root = mkdtempSync(join(tmpdir(), "ignored-paths-"));
    const git = (...args: string[]) => expect(spawnSync("git", args, { cwd: root, encoding: "utf8" }).status).toBe(0);

    try {
      git("init", "--quiet", "--initial-branch=main");
      writeFileSync(join(root, ".gitignore"), ".vercel/\n");
      writeFileSync(join(root, "tracked.json"), "{}\n");
      mkdirSync(join(root, ".vercel/output"), { recursive: true });
      writeFileSync(join(root, ".vercel/output/config.json"), "{}\n");

      const adapter = new FinalInspectionAdapter(root, RESOURCES);

      const inspections = new FinalInspectionRepositoryImplementation(adapter);
      const named = [".vercel/output/config.json", "tracked.json", "~/.claude/settings.json", "../outside.json", "gone.json"];

      expect(await inspections.ignoredPaths(named)).toEqual([".vercel/output/config.json"]);
      expect(await inspections.presentPaths(named)).toEqual([".vercel/output/config.json", "tracked.json"]);
      expect(await inspections.ignoredPaths([])).toEqual([]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

it("asks each product whether its generated tests are fresh", async () => {
  const adapter = new FinalInspectionAdapter("/plant", RESOURCES);
  const runs = [{ status: 0, output: "", line: "api" }, { status: 1, output: "stale", line: "web" }];
  const ran = vi.spyOn(adapter, "runEach").mockResolvedValue(runs);
  const inspections = new FinalInspectionRepositoryImplementation(adapter);

  expect((await inspections.checkFreshness()).map(({ line, status }) => [line, status])).toEqual([["api", 0], ["web", 1]]);
  expect(ran).toHaveBeenCalledWith(["gauge", "make", "--check"]);
});

it("looks for the owner of a file only in the product whose output names it", async () => {
  const owners = new Map([["web", "web/app-domain"], ["admin", "admin/app-domain"]]);
  const resources = { ...RESOURCES, findWorkstream: (file: string, line?: string) => file === "src/orders/order.ts" ? owners.get(line ?? "") : undefined };
  const adapter = new FinalInspectionAdapter("/plant", resources);
  const inspections = new FinalInspectionRepositoryImplementation(adapter);

  expect(await inspections.findWorkstream("src/orders/order.ts", "web")).toBe("web/app-domain");
  expect(await inspections.findWorkstream("src/orders/order.ts", "admin")).toBe("admin/app-domain");
});
