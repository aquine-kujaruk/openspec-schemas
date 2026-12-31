import { describe, expect, it } from "vitest";
import type { RouteStageParams } from "../../../../../shared/domain/schemas/route.schema.ts";
import { StageCheckoutValueObject } from "../../../../domain/value-objects/stage-checkout.value-object.ts";

const PLACE = { home: "/home/ana", repository: "shop", declared: false, change: "add-orders" };

const stageOf = (given: Partial<RouteStageParams> = {}): RouteStageParams => ({
  number: 2, title: "Phase 2: The core", state: "ready", workstream: "app-domain", aggregator: false, waitsFor: [], reads: [], tasks: { done: 0, pending: 1 }, ...given,
});

describe("the builder of a phase", () => {
  it.each([
    { phase: "a workstream of a declared product", declared: true, stage: stageOf({ product: "api" }), agentType: "factory-api-app-domain" },
    { phase: "a workstream in a project that declares none", declared: false, stage: stageOf({ product: "" }), agentType: "factory-app-domain" },
    { phase: "no workstream", declared: true, stage: stageOf({ product: "api", workstream: undefined }), agentType: "factory-phase" },
    { phase: "the seams", declared: true, stage: "seams" as const, agentType: "factory-seams" },
  ])("is $agentType for a phase that is $phase", ({ declared, stage, agentType }) => {
    expect(StageCheckoutValueObject.openedFor({ ...PLACE, declared, stage }).agentType).toBe(agentType);
  });
});

describe("the checkout of a phase", () => {
  it("is under the home folder, in the folder of its repository, on a branch of the same name", () => {
    expect(StageCheckoutValueObject.openedFor({ ...PLACE, stage: stageOf(), session: "s-1" })).toMatchObject({
      phase: 2, checkout: "/home/ana/.worktrees/shop/add-orders--2", branch: "add-orders--2", repair: false, session: "s-1",
    });
  });

  it.each<{ named: string; ordered: Record<string, string>; model?: string }>([
    { named: "its number", ordered: { default: "sonnet", "app-domain": "opus", "2": "haiku" }, model: "haiku" },
    { named: "its workstream", ordered: { default: "sonnet", "app-domain": "opus" }, model: "opus" },
    { named: "default", ordered: { default: "sonnet" }, model: "sonnet" },
    { named: "nothing of it", ordered: { "3": "sonnet" }, model: undefined },
    { named: "an empty entry", ordered: { default: "" }, model: undefined },
  ])("answers $model when the order names it by $named", ({ ordered, model }) => {
    expect(StageCheckoutValueObject.openedFor({ ...PLACE, stage: stageOf(), ordered }).model).toBe(model);
  });
});
