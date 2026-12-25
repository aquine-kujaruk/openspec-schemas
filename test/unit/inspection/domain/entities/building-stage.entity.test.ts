import { describe, expect, it } from "vitest";
import { BuildingStageEntity } from "../../../../../factory/inspection/domain/entities/building-stage.entity.ts";
import type { StageAwaitingParams, StageRecordParams } from "../../../../../factory/inspection/domain/schemas/stage-hold.schema.ts";

const PHASE = "Phase 1: List orders";
const TASK = "app-domain: write the order entity";

const stageOf = (helper: boolean, { done = false, pendingFeedback = false } = {}) => new BuildingStageEntity({
  name: "add-orders", process: "clean-backend", helper, pendingFeedback,
  phases: [{ title: PHASE, tasks: [{ done, text: TASK, workstream: "app-domain" }] }],
});

const recordOf = (waitsOn?: StageAwaitingParams["waitsOn"]): StageRecordParams => ({
  phase: PHASE, failures: 1, waitingFor: "the agent", findings: ["the check of app-domain fails"], owner: "s-1",
  ...(waitsOn ? { awaiting: { waitsOn, phase: PHASE, task: TASK, reported: [] } } : {}),
});

describe("a stage a helper finishes", () => {
  it("does not wait for feedback nor complete the change, which the main agent does", () => {
    expect(stageOf(true, { pendingFeedback: true }).isWaitingForFeedback(false)).toBe(false);
    expect(stageOf(false, { pendingFeedback: true }).isWaitingForFeedback(false)).toBe(true);
    expect(stageOf(false, { pendingFeedback: true }).isWaitingForFeedback(true)).toBe(false);
    expect(stageOf(true, { done: true }).canComplete).toBe(false);
    expect(stageOf(false, { done: true }).canComplete).toBe(true);
    expect(stageOf(false).canComplete).toBe(false);
  });

  it.each([
    { waitsOn: "a helper" as const, helper: true, stands: false },
    { waitsOn: "a helper" as const, helper: false, stands: true },
    { waitsOn: "the person" as const, helper: true, stands: true },
    { waitsOn: "the person" as const, helper: false, stands: true },
  ])("keeps a wait on $waitsOn after passing with helper $helper: $stands", ({ waitsOn, helper, stands }) => {
    const { record } = stageOf(helper).passed(recordOf(waitsOn));

    expect(record).toMatchObject({ phase: PHASE, failures: 0, waitingFor: "the agent", findings: [], owner: "s-1" });
    expect(record.awaiting?.waitsOn).toBe(stands ? waitsOn : undefined);
  });

  it("finishes in silence when its checks pass, while the main agent goes on or yields to the wait", () => {
    expect(stageOf(true).passed(recordOf())).toMatchObject({ refused: [], handed: [] });
    expect(stageOf(false).passed(recordOf())).toMatchObject({ refused: [`add-orders: continue ${PHASE} — ${TASK}`], handed: [] });
    expect(stageOf(false).passed(recordOf("a helper"))).toMatchObject({ refused: [], handed: [expect.stringContaining("waits on a helper")] });
  });

  it("is judged as usual when it fails, and keeps the wait on it", () => {
    const findings = ["the check of app-domain fails:\na rule is broken"];

    expect(stageOf(true).reportedWhileAwaitingHelper(recordOf("a helper"), findings)).toBeUndefined();
    expect(stageOf(false).reportedWhileAwaitingHelper(recordOf("a helper"), findings)?.refused).toContain(findings[0]);
    expect(stageOf(true).failed(recordOf("a helper"), findings).record).toMatchObject({ failures: 2, awaiting: { waitsOn: "a helper" } });
  });
});

describe("what the gate runs of a phase", () => {
  const listed = ["api", "web"].flatMap((line) => [
    { id: `${line}/app-domain`, upstream: [], tests: ["acceptance" as const, "unit" as const] },
    { id: `${line}/modules`, upstream: [`${line}/app-domain`], tests: ["unit" as const] },
  ]);
  const inspected = (...named: string[]) => stageOf(false).inspectionOf(
    { title: PHASE, tasks: named.map((workstream) => ({ done: true, workstream })) }, listed,
  );

  it("is the workstream it builds and the tests of its product, each kind once", () => {
    expect(inspected("web/modules")).toEqual({
      checks: ["web/modules"],
      tests: [{ workstream: "web/modules", kind: "unit" }, { workstream: "web/app-domain", kind: "acceptance" }],
    });
  });

  it("is each product's when the phase builds two", () => {
    expect(inspected("api/app-domain", "web/app-domain").tests).toEqual([
      { workstream: "api/app-domain", kind: "acceptance" }, { workstream: "api/app-domain", kind: "unit" },
      { workstream: "web/app-domain", kind: "acceptance" }, { workstream: "web/app-domain", kind: "unit" },
    ]);
  });
});
