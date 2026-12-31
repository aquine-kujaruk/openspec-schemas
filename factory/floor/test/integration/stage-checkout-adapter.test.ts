import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FactoryStateAdapter } from "../../../shared/infrastructure/adapters/factory-state.adapter.ts";
import { startDecisionModel } from "../../../shared/test/integration/decision-model.fixture.ts";
import { ONE_SCHEMA, change, write } from "../../../../test/schemas/support/factory-fixtures.ts";
import { StageCheckoutAdapter, type StageCheckoutResources } from "../../infrastructure/adapters/stage-checkout.adapter.ts";
import { checkoutOf } from "../acceptance/planned-change.fixture.ts";
import { InMemoryStageMarkAdapter } from "./adapters/in-memory-stage-mark.adapter.ts";

const CHANGE = "add-orders";
const ORDER = "src/order.ts";

let folder: string;
let root: string;

const gitIn = (cwd: string, ...args: string[]): string => {
  const { status, stdout, stderr } = spawnSync("git", args, { cwd, encoding: "utf8" });
  expect(status, stderr).toBe(0);

  return stdout.trim();
};

const git = (...args: string[]) => gitIn(root, ...args);

const adapterOf = (given: Partial<StageCheckoutResources> = {}, checkout = root) => new StageCheckoutAdapter(checkout, {
  declaresProducts: async () => false, routeOf: async () => undefined, findings: async () => [], kinds: async () => [],
  raise: async () => undefined, marks: new InMemoryStageMarkAdapter({}), ...given,
});

/** Where the checkout of a phase of the change goes, beside the original one. */
const checkoutFor = (phase: number) => {
  const { branch } = checkoutOf(CHANGE, phase, "app-domain");

  return { ...checkoutOf(CHANGE, phase, "app-domain"), change: CHANGE, checkout: join(folder, ".worktrees/shop", branch) };
};

const commitIn = (cwd: string, file: string, text: string, message: string): string => {
  write(cwd, file, text);
  gitIn(cwd, "add", "--all");
  gitIn(cwd, "commit", "--quiet", "-m", message);

  return gitIn(cwd, "rev-parse", "HEAD");
};

beforeEach(() => {
  folder = realpathSync(mkdtempSync(join(tmpdir(), "stage-checkout-")));
  root = join(folder, "shop");
  write(root, "factory.config.ts", ONE_SCHEMA);
  write(root, ".gitignore", "node_modules\n.env\nopenspec/changes\n");
  git("init", "--quiet", "--initial-branch=main");
  git("config", "user.name", "test");
  git("config", "user.email", "test@example.com");
  commitIn(root, ORDER, "export const order = 1;\n", "chore: base");
});

afterEach(() => {
  const state = new FactoryStateAdapter();
  for (const checkout of [root, ...[1, 2].map((phase) => checkoutFor(phase).checkout)]) rmSync(state.folderOf(checkout), { recursive: true, force: true });
  rmSync(folder, { recursive: true, force: true });
});

describe("the worktrees of a repository", () => {
  it("are made, merged with the commits of their branch as they were, and removed", () => {
    const { worktrees } = adapterOf();
    const opened = checkoutFor(1);
    expect(worktrees.add(opened.checkout, opened.branch)).toMatchObject({ status: 0 });
    worktrees.keep(opened);
    expect(worktrees.opened(CHANGE)).toEqual([opened]);
    expect(worktrees.place().repository).toBe("shop");

    const commit = commitIn(opened.checkout, "src/invoice.ts", "export {};\n", "feat: invoice");
    const merged = worktrees.merge(opened.branch, "Merge phase 1 of add-orders");
    expect(merged).toEqual({ commit: git("rev-parse", "HEAD") });
    expect(git("rev-parse", "HEAD^2")).toBe(commit);
    expect(git("log", "-1", "--format=%s")).toBe("Merge phase 1 of add-orders");

    worktrees.remove(opened.checkout, opened.branch, false);
    expect(existsSync(opened.checkout)).toBe(false);
    expect(git("branch", "--list", opened.branch)).toBe("");
    expect(worktrees.opened()).toEqual([]);
  });

  it("are the same seen from any of them", () => {
    const opened = checkoutFor(1);
    const { worktrees } = adapterOf();
    worktrees.add(opened.checkout, opened.branch);
    worktrees.keep(opened);
    const other = checkoutFor(2);
    worktrees.add(other.checkout, other.branch);
    const seen = adapterOf({}, other.checkout).worktrees;

    expect(seen.opened(CHANGE)).toEqual([opened]);
    expect(seen.place()).toEqual(worktrees.place());
  });

  it("undo a merge both sides changed, and name the file", () => {
    const { worktrees } = adapterOf();
    const { checkout, branch } = checkoutFor(1);
    worktrees.add(checkout, branch);
    commitIn(checkout, ORDER, "export const order = 2;\n", "feat: two");
    const head = commitIn(root, ORDER, "export const order = 3;\n", "feat: three");

    expect(worktrees.merge(branch, "Merge phase 1 of add-orders")).toEqual({ conflict: [ORDER] });
    expect(git("rev-parse", "HEAD")).toBe(head);
    expect(git("status", "--porcelain")).toBe("");
  });

  it("put work away in a commit with no trailer, and take it up again", () => {
    const { worktrees } = adapterOf();
    const { checkout, branch } = checkoutFor(1);
    worktrees.add(checkout, branch);
    write(checkout, "src/half.ts", "half\n");
    expect(worktrees.uncommitted(checkout)).toEqual(["src/half.ts"]);
    expect(worktrees.putAway(checkout, branch, "chore: put away")).toBe(true);
    expect(gitIn(checkout, "log", "-1", "--format=%s%n%(trailers)")).toBe("chore: put away");
    worktrees.remove(checkout, branch, true);
    commitIn(root, "src/later.ts", "later\n", "feat: later");

    expect(worktrees.add(checkout, branch)).toMatchObject({ status: 0 });
    expect(["src/half.ts", "src/later.ts"].map((file) => existsSync(join(checkout, file)))).toEqual([true, true]);
  });

  it("have no work to keep when their branch adds nothing", () => {
    const { worktrees } = adapterOf();
    const { checkout, branch } = checkoutFor(1);
    worktrees.add(checkout, branch);

    expect(worktrees.putAway(checkout, branch, "chore: put away")).toBe(false);
  });

  it("are left of a build once no checkout holds the change, or its phase is merged and nobody repairs it", () => {
    const { worktrees } = adapterOf();
    const opened = checkoutFor(1);
    worktrees.add(opened.checkout, opened.branch);
    const left = (holds: boolean) => worktrees.left(() => holds).map(({ branch, reason }) => ({ branch, reason }));

    expect(left(true)).toEqual([]);
    expect(left(false)).toEqual([{ branch: opened.branch, reason: "no checkout holds add-orders open" }]);

    git("commit", "--quiet", "--allow-empty", "-m", "feat: close it\n\nFactory-Stage: add-orders 1");
    expect(left(true)).toEqual([{ branch: opened.branch, reason: "phase 1 of add-orders is merged" }]);
    worktrees.keep({ ...opened, repair: true });
    expect(left(true)).toEqual([]);
  });
});

describe("a checkout made for a phase", () => {
  it("holds the change git ignores and the environment file of the original checkout, and has the phase started", async () => {
    const decisionModel = await startDecisionModel();

    try {
      for (const [name, value] of Object.entries(decisionModel.environment)) vi.stubEnv(name, value ?? "");

      write(root, ".claude/skills/setup/assets/manifest.json", JSON.stringify({
        package: "backend", version: "1.2.0", command: "factory-1.2.0.tgz", agents: ["claude"], schemas: [], phases: [], instructions: {}, guards: [],
        packageManager: { name: "apm", version: "0.35.1" }, project: { testRunner: "factory", typeChecker: { name: "factory", version: "1.2.0" } },
      }));

      git("add", "--all");
      git("commit", "--quiet", "-m", "chore: equipment");
      change(root, CHANGE, { parts: { phases: [false] } });
      writeFileSync(join(root, ".env"), "MADE_UP=original\n");
      chmodSync(join(root, ".env"), 0o600);

      const project = adapterOf();
      const { checkout, branch } = checkoutFor(1);
      project.worktrees.add(checkout, branch);
      const { status, output } = project.prepare(checkout, CHANGE, 1, false);

      expect(status, output).toBe(0);
      expect(output).toContain("in implementation: add-orders");
      expect(readFileSync(join(checkout, ".env"), "utf8")).toBe("MADE_UP=original\n");
      expect(statSync(join(checkout, ".env")).mode & 0o777).toBe(0o600);
      expect(project.planOf(checkout, CHANGE)).toBe(project.planOf(root, CHANGE));
    } finally {
      vi.unstubAllEnvs();
      decisionModel.stop();
    }
  }, 120_000);

  it("gives the text of its phase back to the plan of the change, and no other", () => {
    change(root, CHANGE, { parts: { phases: [false, false] } });
    const project = adapterOf();
    const { checkout, branch } = checkoutFor(2);
    project.worktrees.add(checkout, branch);
    const plan = project.planOf(root, CHANGE);
    write(checkout, `openspec/changes/${CHANGE}/plan.md`, plan.replaceAll("- [ ]", "- [x]"));

    project.bringPhase(checkout, CHANGE, 2);

    const [before, second] = project.planOf(root, CHANGE).split("### Phase 2:");
    expect(before).toBe(plan.split("### Phase 2:")[0]);
    expect(second).toContain("- [x]");
    expect(second).not.toContain("- [ ]");
  });
});

describe("what a checkout asks of the project", () => {
  it("is the builders by their type, and nothing else of that folder", () => {
    for (const name of ["factory-seams", "factory-app-domain", "mine"]) write(root, `.claude/agents/${name}.md`, "text");

    expect(adapterOf().builders()).toEqual(["factory-app-domain", "factory-seams"]);
  });

  it("is what was raised in it, taken to the change without what the change already knew", async () => {
    change(root, CHANGE, { parts: { phases: [false, false] } });
    const known = { source: "the completion gate", names: CHANGE, findings: ["a check fails"] };
    const asked = { source: "the implement phase", names: "app-domain", findings: ["who may cancel an order?"] };
    const folder = `openspec/changes/${CHANGE}/feedback.json`;
    const raise = vi.fn(async () => undefined);
    const project = adapterOf({ raise });
    const { checkout, branch } = checkoutFor(1);
    project.worktrees.add(checkout, branch);
    write(root, folder, JSON.stringify([known]));
    write(checkout, folder, JSON.stringify([known]));
    await project.takeFeedback(checkout, CHANGE);
    expect(raise).not.toHaveBeenCalled();

    write(checkout, folder, JSON.stringify([known, asked]));
    expect(project.raisedIn(checkout, CHANGE)).toEqual([asked]);

    await project.takeFeedback(checkout, CHANGE);
    expect(raise.mock.calls).toEqual([[CHANGE, asked]]);
    expect(project.raisedIn(checkout, CHANGE)).toEqual([]);
    expect(JSON.parse(readFileSync(join(checkout, folder), "utf8"))).toEqual([known]);

    write(root, folder, "[]");
    await project.takeFeedback(checkout, CHANGE);
    expect(existsSync(join(checkout, folder))).toBe(false);
  });

  it("is the mark of its phase taken away, and the feedback left on it", async () => {
    const raise = vi.fn(async () => undefined);
    const marks = new InMemoryStageMarkAdapter({ labels: { 1: ["phase", "building"], 2: ["building"] } });
    const project = adapterOf({ raise, marks });

    project.release(CHANGE, 1);
    expect(marks.written).toEqual([{ phase: 1, labels: ["phase"] }]);

    await project.raise(CHANGE, 1, "it could not be closed");
    expect(raise).toHaveBeenCalledWith(CHANGE, { source: "the implement phase", names: "phase 1", findings: ["it could not be closed"] });
  });
});
