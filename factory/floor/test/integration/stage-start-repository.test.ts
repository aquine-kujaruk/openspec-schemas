import { existsSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { join } from "node:path";
import { afterAll, afterEach, describe, expect, it } from "vitest";
import { ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { StageStartAdapter } from "../../infrastructure/adapters/stage-start.adapter.ts";
import { StageStartRepositoryImplementation } from "../../infrastructure/repository-implementations/stage-start.repository-implementation.ts";
import { InMemoryStageMarkAdapter } from "./adapters/in-memory-stage-mark.adapter.ts";
import { startDecisionModel } from "../../../shared/test/integration/decision-model.fixture.ts";
import { change, scratchProject, write } from "../../../../test/schemas/support/factory-fixtures.ts";

const { self } = new ProcessAdapter();
const decisionModel = await startDecisionModel();

const roots: string[] = [];
const productPath = "src/orders/domain/entities/order.entity.ts";

const run = (root: string, ...args: string[]) =>
  self(root, args, { ...process.env, ...decisionModel.environment, CLAUDE_PROJECT_DIR: root });

afterAll(() => decisionModel.stop());

/** The phase the checkout started, read as a command run in its folder records it. */
const startedIn = (root: string, name: string) => new StageStartAdapter(realpathSync(root), () => ({ status: 0, output: "" })).startedStage(name);

const metadataOf = (root: string, name: string) => readFileSync(join(root, "openspec/changes", name, ".openspec.yaml"), "utf8");

function project() {
  const root = scratchProject("stage-start-repository-");
  roots.push(root);

  return root;
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe("stage start repository", () => {
  it("prepares the roots and generates gauges when starting a ready work order, allowing product writes", () => {
    const root = project();
    const name = "add-orders";
    change(root, name, { parts: { phases: [true, false] } });
    expect(startedIn(root, name)).toBeUndefined();
    expect(run(root, "write", "authorize", productPath).status).toBe(2);
    expect(run(root, "stage", "hold")).toEqual({ status: 0, output: "" });

    const metadata = metadataOf(root, name);
    const started = run(root, "stage", "start", name);
    expect(started.status, started.output).toBe(0);
    expect(metadataOf(root, name)).toBe(metadata);
    expect(started.output).toContain("in implementation: add-orders — Phase 2: Step 2 works");
    expect(existsSync(join(root, "src/shared/domain"))).toBe(true);
    expect(readFileSync(join(root, "test/acceptance/orders/get-order.feature.test.ts"), "utf8")).toContain("looking for");
    expect(startedIn(root, name)).toEqual({ number: 2, title: "Phase 2: Step 2 works" });
    expect(existsSync(join(root, "openspec/changes", name, "gate.json"))).toBe(false);
    expect(run(root, "write", "authorize", productPath)).toEqual({ status: 0, output: "" });

    change(root, name, { parts: { phases: [true, true] } });
    expect(startedIn(root, name)).toEqual({ number: 2, title: "Phase 2: Step 2 works" });
  }, 120_000);

  it("leaves no stage record when readiness fails or there are no tasks left", () => {
    const root = project();
    const name = "add-orders";
    change(root, name, { parts: { questions: ["Which currency?"] } });
    const refused = run(root, "stage", "start", name);
    expect(refused.status).toBe(1);
    expect(refused.output).toContain("no-open-questions");
    expect(startedIn(root, name)).toBeUndefined();

    change(root, name, { parts: { phases: [true] } });
    const finished = run(root, "stage", "start", name);
    expect(finished).toEqual({ status: 0, output: "every task of add-orders is done: the verify phase is next" });
    expect(startedIn(root, name)).toBeUndefined();
  }, 120_000);

  it("keeps a spec-plan stage open until the builder verifies it", () => {
    const root = project();
    const name = "record-outage";
    write(root, "openspec/config.yaml", "schema: spec-plan\n");
    change(root, name, { schema: "spec-plan", deltas: {} });

    const started = run(root, "stage", "start", name);
    expect(started.status, started.output).toBe(0);
    expect(existsSync(join(root, "src"))).toBe(false);
    const refusal = run(root, "write", "authorize", productPath);
    expect(refusal.status).toBe(2);
    expect(refusal.output).toContain("spec-plan");
    expect(run(root, "write", "authorize", "docs/outage.md")).toEqual({ status: 0, output: "" });

    expect(run(root, "stage", "hold", "--helper")).toEqual({ status: 0, output: "" });
    expect(startedIn(root, name)).toEqual({ number: 1, title: "Phase 1: Step 1 works" });
    expect(existsSync(join(root, "openspec/changes", name, "gate.json"))).toBe(false);

    expect(run(root, "stage", "hold")).toEqual({
      status: 2,
      output: "record-outage: continue Phase 1: Step 1 works — build `step1.ts`",
    });

    expect(startedIn(root, name)).toEqual({ number: 1, title: "Phase 1: Step 1 works" });

    change(root, name, { schema: "spec-plan", deltas: {}, parts: { phases: [true] } });

    expect(run(root, "stage", "hold")).toEqual({
      status: 2,
      output: "record-outage: verify the change with factory work-order inspect record-outage",
    });

    const verified = run(root, "work-order", "inspect", name);
    expect(verified.status, verified.output).toBe(0);
    expect(run(root, "stage", "hold")).toEqual({ status: 0, output: "" });
    expect(startedIn(root, name)).toBeUndefined();

    const prepared = run(root, "line", "prepare");
    expect(prepared.status, prepared.output).toBe(0);
    expect(existsSync(join(root, "src/shared/domain"))).toBe(true);
  }, 120_000);

  it("lets a no-code work order fix a legacy product and reach verification", () => {
    const root = project();
    const name = "fix-legacy";
    const legacy = "api-legacy";
    const legacyPath = `apps/${legacy}/src/main.ts`;
    write(root, "factory.config.ts", `export default { products: { "${legacy}": { root: "apps/${legacy}", legacy: true } } };\n`);
    change(root, name, { schema: "spec-plan", product: legacy, deltas: {} });

    const started = run(root, "stage", "start", name);
    expect(started.status, started.output).toBe(0);
    expect(run(root, "write", "authorize", legacyPath)).toEqual({ status: 0, output: "" });
    expect(run(root, "stage", "hold").output).toContain("continue Phase 1");

    change(root, name, { schema: "spec-plan", product: legacy, deltas: {}, parts: { phases: [true] } });
    const verified = run(root, "work-order", "inspect", name);
    expect(verified.status, verified.output).toBe(0);
    expect(run(root, "stage", "hold")).toEqual({ status: 0, output: "" });
  }, 120_000);
});

describe("the marks of the issues of a change", () => {
  const starting = { prepareStage: async () => ({ success: true, output: "" }), startedStage: () => undefined };

  const repositoryOver = (given: ConstructorParameters<typeof InMemoryStageMarkAdapter>[0]) => {
    const issues = new InMemoryStageMarkAdapter(given);

    return { issues, repository: new StageStartRepositoryImplementation(starting, issues) };
  };

  it("reads the labels of each issue as the mark of its phase, and no other label", async () => {
    const { repository } = repositoryOver({ labels: { 1: ["closed"], 2: ["urgent", "building"], 3: ["urgent"], 4: ["building", "closed"] } });

    expect(await repository.marksOf("add-orders")).toEqual({ marks: { 1: "closed", 2: "building", 4: "closed" }, read: "read" });
  });

  it.each([
    ["an issue with no mark", ["urgent"], "written", ["urgent", "building"]],
    ["an issue marked closed", ["closed", "urgent"], "written", ["urgent", "building"]],
    ["an issue already marked", ["urgent", "building"], "already building", undefined],
  ])("marks the start of a phase on %s", async (_title, held, marked, written) => {
    const { issues, repository } = repositoryOver({ labels: { 1: held } });

    expect(await repository.markBuilding("add-orders", 1)).toBe(marked);
    expect(issues.written).toEqual(written ? [{ phase: 1, labels: written }] : []);
  });

  it("goes on when GitHub does not answer, or answers no issue for the phase", async () => {
    const { issues, repository } = repositoryOver({ labels: { 1: [] }, answers: false });

    expect(await repository.marksOf("add-orders")).toEqual({ marks: {}, read: "unreachable" });
    expect(await repository.markBuilding("add-orders", 1)).toBe("unreachable");
    expect(issues.written).toEqual([]);
    expect(await repositoryOver({ labels: { 1: [] } }).repository.markBuilding("add-orders", 2)).toBe("unreachable");
  });

  it("marks nothing in a project that keeps its changes in the folder", async () => {
    const { repository } = repositoryOver({});

    expect(await repository.marksOf("add-orders")).toEqual({ marks: {}, read: "none" });
    expect(await repository.markBuilding("add-orders", 1)).toBe("none");
  });
});
