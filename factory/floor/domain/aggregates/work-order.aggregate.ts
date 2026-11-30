import type { WorkOrderRecordParams } from "../../../shared/domain/schemas/work-order-record.schema.ts";
import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import type { LineNameParams } from "../../../shared/domain/schemas/line-name.schema.ts";
import type { ProcessNameParams } from "../../../shared/domain/schemas/process-name.schema.ts";
import { PlanEntity } from "../entities/plan.entity.ts";
import { StageEntity } from "../entities/stage.entity.ts";
import { WorkOrderException } from "../../domain/exceptions/work-order.exceptions.ts";
import type { DayParams } from "../schemas/day.schema.ts";
import { WorkOrderSchema, type WorkOrderParams } from "../schemas/work-order.schema.ts";
import { deltaRequirementsOf, parsePlan } from "../../../shared/domain/schemas/plan-document.schema.ts";
import { DecisionValueObject } from "../value-objects/decision.value-object.ts";
import { OperationValueObject } from "../value-objects/operation.value-object.ts";
import { FeedbackValueObject } from "../value-objects/feedback.value-object.ts";
import { DrawingRevisionValueObject } from "../value-objects/drawing-revision.value-object.ts";
import type { WorkOrderNameParams } from "../../../shared/domain/schemas/work-order-name.schema.ts";

type ClosedWorkOrder = {
  readonly name: WorkOrderNameParams;
  readonly process: ProcessNameParams;
  readonly line?: LineNameParams;
  readonly plan: PlanEntity;
  readonly revisions: readonly DrawingRevisionValueObject[];
  readonly feedback: readonly FeedbackValueObject[];
  readonly closedOn: DayParams;
};

export class WorkOrderAggregate {
  readonly name!: WorkOrderNameParams;
  readonly process!: ProcessNameParams;
  readonly line?: LineNameParams;
  readonly revisions!: DrawingRevisionValueObject[];
  readonly feedback!: FeedbackValueObject[];
  private currentPlan!: PlanEntity;

  constructor(props: WorkOrderParams) {
    validateSchema(this, WorkOrderSchema, props);
  }

  static from({ name, process, line, plan, revisions, feedback }: WorkOrderRecordParams): WorkOrderAggregate {
    const document = parsePlan(plan);

    return new WorkOrderAggregate({
      name,
      process,
      line,
      plan: new PlanEntity({
        stages: document.phases.map(({ title, tasks }) => new StageEntity({
          title,
          operations: tasks.map(({ text, done, workstream }) => new OperationValueObject({ text, done, workCenter: workstream })),
        })),
        decisions: document.changeDecisions.flatMap(({ text, tags }) => {
          const decidedBy = tags.find((tag) => tag.name === "by")?.value;

          return decidedBy === "person" || decidedBy === "agent" ? [new DecisionValueObject({ text, decidedBy: decidedBy })] : [];
        }),
        openQuestions: document.openQuestions,
        releasedOn: /^\d{4}-\d{2}-\d{2}$/.test(document.approvedAt ?? "") ? document.approvedAt : undefined,
      }),
      revisions: revisions.map(({ drawing, document: delta }) => new DrawingRevisionValueObject({
        drawing,
        requirements: deltaRequirementsOf(delta).map((requirement) => ({ name: requirement.name })),
      })),
      feedback: feedback.map((signal) => new FeedbackValueObject(signal)),
    });
  }

  get plan(): PlanEntity {
    return this.currentPlan;
  }

  isReleased(): boolean {
    return this.plan.releasedOn !== undefined && this.plan.openQuestions.length === 0;
  }

  release(day: DayParams): void {
    if (this.plan.openQuestions.length)
      throw new WorkOrderException("the plan has open questions");

    this.currentPlan = new PlanEntity({ ...this.plan, releasedOn: day });
  }

  startNextStage(): StageEntity {
    this.requireRelease();
    const next = this.plan.stages.find((stage) => !stage.complete);
    if (!next) throw new WorkOrderException("nothing to build");

    return next;
  }

  close(day: DayParams): ClosedWorkOrder {
    this.requireRelease();

    return {
      name: this.name,
      process: this.process,
      line: this.line,
      plan: this.plan,
      revisions: [...this.revisions],
      feedback: [...this.feedback],
      closedOn: day,
    };
  }

  private requireRelease(): void {
    if (!this.plan.releasedOn)
      throw new WorkOrderException("the plan has not been released");

    if (this.plan.openQuestions.length)
      throw new WorkOrderException("the plan has open questions");
  }
}
