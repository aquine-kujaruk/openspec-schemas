import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { afterAll, afterEach, describe, expect, it } from "vitest";
import { ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { startDecisionModel } from "../../../shared/test/integration/decision-model.fixture.ts";
import { change, scratchProject, write } from "../../../../test/schemas/support/factory-fixtures.ts";

const { self } = new ProcessAdapter();
const decisionModel = await startDecisionModel();

const roots: string[] = [];
const productPath = "src/orders/domain/entities/order.entity.ts";

const run = (root: string, ...args: string[]) =>
  self(root, args, { ...process.env, ...decisionModel.environment, CLAUDE_PROJECT_DIR: root });

afterAll(() => decisionModel.stop());

const isStarted = (root: string, name: string) =>
  /^x-stage: /m.test(readFileSync(join(root, "openspec/changes", name, ".openspec.yaml"), "utf8"));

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
    expect(isStarted(root, name)).toBe(false);
    expect(run(root, "write", "authorize", productPath).status).toBe(2);
    expect(run(root, "stage", "hold")).toEqual({ status: 0, output: "" });

    const started = run(root, "stage", "start", name);
    expect(started.status, started.output).toBe(0);
    expect(started.output).toContain("in implementation: add-orders — Phase 2: Step 2 works");
    expect(existsSync(join(root, "src/shared/domain"))).toBe(true);
    expect(readFileSync(join(root, "test/acceptance/orders/get-order.feature.test.ts"), "utf8")).toContain("looking for");
    expect(isStarted(root, name)).toBe(true);
    expect(existsSync(join(root, "openspec/changes", name, "gate.json"))).toBe(false);
    expect(run(root, "write", "authorize", productPath)).toEqual({ status: 0, output: "" });

    change(root, name, { parts: { phases: [true, true] } });
    expect(isStarted(root, name)).toBe(true);
  }, 120_000);

  it("leaves no stage record when readiness fails or there are no tasks left", () => {
    const root = project();
    const name = "add-orders";
    change(root, name, { parts: { questions: ["Which currency?"] } });
    const refused = run(root, "stage", "start", name);
    expect(refused.status).toBe(1);
    expect(refused.output).toContain("no-open-questions");
    expect(isStarted(root, name)).toBe(false);

    change(root, name, { parts: { phases: [true] } });
    const finished = run(root, "stage", "start", name);
    expect(finished).toEqual({ status: 0, output: "every task of add-orders is done: the verify phase is next" });
    expect(isStarted(root, name)).toBe(false);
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
    expect(isStarted(root, name)).toBe(true);
    expect(existsSync(join(root, "openspec/changes", name, "gate.json"))).toBe(false);

    expect(run(root, "stage", "hold")).toEqual({
      status: 2,
      output: "record-outage: continue Phase 1: Step 1 works — build `step1.ts`",
    });

    expect(isStarted(root, name)).toBe(true);

    change(root, name, { schema: "spec-plan", deltas: {}, parts: { phases: [true] } });

    expect(run(root, "stage", "hold")).toEqual({
      status: 2,
      output: "record-outage: verify the change with factory work-order inspect record-outage",
    });

    const verified = run(root, "work-order", "inspect", name);
    expect(verified.status, verified.output).toBe(0);
    expect(run(root, "stage", "hold")).toEqual({ status: 0, output: "" });
    expect(isStarted(root, name)).toBe(false);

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
