import { describe, expect, it } from "vitest";
import { BuildingStageEntity } from "../../../../domain/entities/building-stage.entity.ts";
import type { StageAwaitingParams, StageRecordParams } from "../../../../domain/schemas/stage-hold.schema.ts";

const PHASE = "Phase 1: List orders";
const TASK = "app-domain: write the order entity";

const stageOf = (helper: boolean, { done = false, pendingFeedback = false } = {}) => new BuildingStageEntity({
  name: "add-orders", process: "clean-backend", helper, pendingFeedback, started: 1, route: { mayStart: [] },
  phases: [{ number: 1, title: PHASE, tasks: [{ done, text: TASK, workstream: "app-domain" }] }],
});

const recordOf = (waitsOn?: StageAwaitingParams["waitsOn"]): StageRecordParams => ({
  phase: PHASE, number: 1, failures: 1, waitingFor: "the agent", findings: ["the check of app-domain fails"], owner: "s-1",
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

    expect(record).toMatchObject({ phase: PHASE, number: 1, failures: 0, waitingFor: "the agent", findings: [], owner: "s-1" });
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

describe("the phase a checkout goes on with", () => {
  const built = (started: number | undefined, closed: number[], mayStart: number[]) => new BuildingStageEntity({
    name: "add-orders", process: "clean-backend", helper: false, started, route: { mayStart },
    phases: [1, 2, 3].map((number) => ({ number, title: `Phase ${number}`, tasks: [{ done: closed.includes(number), text: `task ${number}` }] })),
  });

  it.each([
    { started: 2, closed: [], mayStart: [1], next: 2, inspected: 2 },
    { started: 2, closed: [2], mayStart: [1], next: 1, inspected: 2 },
    { started: undefined, closed: [1], mayStart: [2], next: 2, inspected: 2 },
    { started: 3, closed: [1, 2, 3], mayStart: [], next: undefined, inspected: 3 },
  ])("is $next with $started started, $closed closed and $mayStart free to start, and $inspected is inspected", ({ started, closed, mayStart, next, inspected }) => {
    const stage = built(started, closed, mayStart);

    expect([stage.nextPhase?.number, stage.phaseToInspect?.number]).toEqual([next, inspected]);
  });

  it("names the command that starts another phase by its number", () => {
    expect(built(2, [2], [1]).passed(recordOf()).refused).toEqual(["add-orders: start Phase 1 with factory stage start add-orders 1 — task 1"]);
  });
});

describe("what the gate runs of a phase", () => {
  const listed = ["api", "web"].flatMap((line) => [
    { id: `${line}/app-domain`, upstream: [], tests: ["acceptance" as const, "unit" as const] },
    { id: `${line}/modules`, upstream: [`${line}/app-domain`], tests: ["unit" as const] },
  ]);

  const inspected = (...named: string[]) => stageOf(false).inspectionOf(
    { number: 1, title: PHASE, tasks: named.map((workstream) => ({ done: true, workstream })) }, listed,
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
