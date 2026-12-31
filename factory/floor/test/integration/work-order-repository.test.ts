import { WorkOrderException } from "../../domain/exceptions/work-order.exceptions.ts";
import { describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { WorkOrderAdapterInterface } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import { WorkOrderAggregate } from "../../domain/aggregates/work-order.aggregate.ts";
import { WorkOrderRepositoryImplementation } from "../../infrastructure/repository-implementations/work-order.repository-implementation.ts";
import { OpenSpecAdapter } from "../../../shared/infrastructure/adapters/openspec.adapter.ts";
import { change, scratchProject, startHere } from "../../../../test/schemas/support/factory-fixtures.ts";


describe("work order repository", () => {
  it("reads, updates and lists work order artifacts through the shared OpenSpec adapter", () => {
    const root = scratchProject("open-spec-artifacts-");
    const adapter = new OpenSpecAdapter();
    const plan = { root, path: "openspec/changes/ship/plan.md" };

    try {
      adapter.writeArtifact({ root, path: "openspec/changes/ship/.openspec.yaml" }, "schema: clean-backend\n");
      const undeclared = { root, path: "openspec/changes/ship/notes.md" };

      expect(() => adapter.writeArtifact(undeclared, "notes")).toThrow(/Ask the person/);
      expect(adapter.readArtifact(undeclared)).toBeUndefined();
      expect(adapter.readArtifact(plan)).toBeUndefined();
      adapter.writeArtifact(plan, "# Ship\n");
      adapter.updateArtifact(plan, (text) => `${text}\nReady.\n`);
      expect(adapter.listArtifacts(root, "openspec/changes/*/plan.md")).toEqual([plan.path]);
      expect(adapter.readChange(root, "ship")?.plan).toBe("# Ship\n\nReady.\n");

      adapter.raise(root, "ship", { source: "the person", names: "plan", findings: ["Review the label"] });
      adapter.raise(root, "ship", { source: "the person", names: "plan", findings: ["Check the package"] });

      expect(adapter.raised(root, "ship")).toEqual([
        { source: "the person", names: "plan", findings: ["Check the package"] },
      ]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("maps the document without replacing it when the order is released", async () => {
    let released: string | undefined;

    const resource: WorkOrderAdapterInterface = {
      async archive() { return { success: true, output: "" }; },
      async listOrders() { return ["ship"]; },
      listStarted() { return []; },
      async readOrder(name) { return {
        name,
        process: "clean-backend",
        lines: ["server"],
        plan: "# Ship\n\n## Phases\n\n### Phase 1: Wire\n\n- [ ] modules: compose\n",
        revisions: [{ drawing: "shipping/send", document: "## ADDED Requirements\n\n### Requirement: Ship safely\n" }],
        feedback: [{ from: "the person", names: "phase 1", says: "check the label" }],
      }; },
      async writeRelease(_name, day) { released = day; },
    };

    const orders = new WorkOrderRepositoryImplementation(resource);
    const order = WorkOrderAggregate.from((await orders.findWorkOrder("ship"))!);
    expect(order.process).toBe("clean-backend");
    expect(order.revisions[0]?.requirements[0]?.name).toBe("Ship safely");
    expect(order.feedback[0]?.says).toBe("check the label");
    order.release("2026-11-17");
    expect(order.stageNumbered(1).operations[0]?.workCenter).toBe("modules");
    await orders.saveWorkOrder(order);
    expect(released).toBe("2026-11-17");
  });
});

it("lists a change as started only in the checkout that started it", () => {
  const roots = ["started-here-", "started-elsewhere-"].map((prefix) => scratchProject(prefix));
  const [here, elsewhere] = roots as [string, string];

  try {
    for (const root of roots) change(root, "ship");
    startHere(here, "ship", "Phase 1: Step 1 works", 1);
    const adapter = new OpenSpecAdapter(here);

    expect(adapter.listStarted(here).map(({ name }) => name)).toEqual(["ship"]);
    expect(adapter.isStarted(here, "ship")).toBe(true);
    expect(adapter.readChange(here, "ship")?.stage).toBe("Phase 1: Step 1 works");
    expect(adapter.listStarted(elsewhere)).toEqual([]);
    expect(adapter.readChange(elsewhere, "ship")?.stage).toBeUndefined();
  } finally {
    for (const root of roots) rmSync(root, { recursive: true, force: true });
  }
});

it("keeps a phase started once its feedback is taken in", async () => {
  const root = scratchProject("feedback-taken-");

  try {
    change(root, "ship");
    startHere(root, "ship", "Phase 2: Step 2 works", 2);
    const adapter = new OpenSpecAdapter(root);
    await adapter.closeSignal("ship", "the person");

    expect(adapter.readChange(root, "ship")?.stage).toBe("Phase 2: Step 2 works");
    await adapter.closeSignal("other", "the person");
    expect(adapter.isStarted(root, "other")).toBe(false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

it("surfaces malformed OpenSpec metadata as a work order exception", async () => {
  const root = mkdtempSync(join(tmpdir(), "malformed-work-order-"));
  const adapter = new OpenSpecAdapter(root);

  try {
    mkdirSync(join(root, "openspec/changes/ship"), { recursive: true });
    writeFileSync(join(root, "openspec/changes/ship/.openspec.yaml"), "schema: [clean-backend]\n");
    const orders = new WorkOrderRepositoryImplementation(adapter);
    await expect(orders.findWorkOrder("ship")).rejects.toBeInstanceOf(WorkOrderException);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
