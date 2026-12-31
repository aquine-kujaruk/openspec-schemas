import { describe, expect, it } from "vitest";
import { WorkOrderAggregate } from "../../../../domain/aggregates/work-order.aggregate.ts";
import { PlanEntity } from "../../../../domain/entities/plan.entity.ts";
import { StageEntity } from "../../../../domain/entities/stage.entity.ts";
import { WorkOrderException } from "../../../../domain/exceptions/work-order.exceptions.ts";
import { OperationValueObject } from "../../../../domain/value-objects/operation.value-object.ts";
import { FeedbackValueObject } from "../../../../domain/value-objects/feedback.value-object.ts";
import { DrawingRevisionValueObject } from "../../../../domain/value-objects/drawing-revision.value-object.ts";




const RELEASED_ON = "2026-11-17";
const CLOSED_ON = "2026-11-20";

const stage = (number: number, title: string, ...done: boolean[]) =>
  new StageEntity({
    number,
    title,
    operations: done.map((finished, index) => new OperationValueObject({
      text: `Operation ${index + 1}`,
      done: finished,
    })),
  });

const orderFor = (plan: PlanEntity) => new WorkOrderAggregate({
  name: "list-orders",
  process: "clean-cli",
  lines: ["api"],
  plan,
  revisions: [new DrawingRevisionValueObject({
    drawing: "specs/orders/list-orders/spec.md",
    requirements: [{ name: "Orders are listed", operation: "adds", decidedBy: "person" }],
  })],
  feedback: [new FeedbackValueObject({
    from: "the implement phase",
    names: "orders",
    says: "Define the default sort",
  })],
});

describe("a work order", () => {
  it("records release before a stage can start", () => {
    const first = stage(1, "Build", false);
    const order = orderFor(new PlanEntity({ stages: [first] }));

    expect(() => order.stageNumbered(1)).toThrow(WorkOrderException);
    order.release(RELEASED_ON);

    expect(order.plan.releasedOn).toBe(RELEASED_ON);
    expect(order.stageNumbered(1)).toBe(first);
  });

  it("refuses release and progression while the plan has open questions", () => {
    const stages = [stage(1, "Build", false)];
    const openQuestions = ["Which currency?"];
    const order = orderFor(new PlanEntity({ stages, openQuestions }));
    const reopened = orderFor(new PlanEntity({ stages, openQuestions, releasedOn: RELEASED_ON }));

    expect(() => order.release(RELEASED_ON)).toThrow("the plan has open questions");
    expect(() => reopened.stageNumbered(1)).toThrow("the plan has open questions");
  });

  it("gives the stage of a number, whatever is done, and does not tick it", () => {
    const finished = stage(1, "Build", true);
    const next = stage(2, "Verify", true, false);
    const order = orderFor(new PlanEntity({ stages: [finished, next], releasedOn: RELEASED_ON }));

    expect(order.stageNumbered(1)).toBe(finished);
    expect(order.stageNumbered(2)).toBe(next);
    expect(next.operations.map((operation) => operation.done)).toEqual([true, false]);
  });

  it("has no stage of a number the plan lacks", () => {
    const order = orderFor(new PlanEntity({ stages: [stage(1, "Build", true)], releasedOn: RELEASED_ON }));

    expect(() => order.stageNumbered(7)).toThrow("the plan has no phase 7");
  });

  it("takes a dated snapshot that stands apart from a later release", () => {
    const order = orderFor(new PlanEntity({ stages: [], releasedOn: RELEASED_ON }));
    const closed = order.close(CLOSED_ON);
    order.release("2026-11-18");

    expect(closed).toMatchObject({
      name: "list-orders",
      lines: ["api"],
      plan: { releasedOn: RELEASED_ON },
      closedOn: CLOSED_ON,
      revisions: [{ drawing: "specs/orders/list-orders/spec.md" }],
      feedback: [{ names: "orders" }],
    });

    expect(closed.revisions).not.toBe(order.revisions);
    expect(closed.feedback).not.toBe(order.feedback);
  });
});
