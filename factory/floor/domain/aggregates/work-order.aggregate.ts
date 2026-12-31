import type { WorkOrderRecordParams } from "../../../shared/domain/schemas/work-order-record.schema.ts";
import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { PlanEntity } from "../entities/plan.entity.ts";
import { StageEntity } from "../entities/stage.entity.ts";
import { WorkOrderException } from "../../domain/exceptions/work-order.exceptions.ts";
import type { ModuleFoldersParams } from "../schemas/stage.schema.ts";
import { WorkOrderSchema, type WorkOrderParams } from "../schemas/work-order.schema.ts";
import { deltaRequirementsOf, parsePlan } from "../../../shared/domain/schemas/plan-document.schema.ts";
import { DecisionValueObject } from "../value-objects/decision.value-object.ts";
import { OperationValueObject } from "../value-objects/operation.value-object.ts";
import { FeedbackValueObject } from "../value-objects/feedback.value-object.ts";
import { DrawingRevisionValueObject } from "../value-objects/drawing-revision.value-object.ts";

type ClosedWorkOrder = {
  readonly name: string;
  readonly process: string;
  readonly lines: readonly string[];
  readonly plan: PlanEntity;
  readonly revisions: readonly DrawingRevisionValueObject[];
  readonly feedback: readonly FeedbackValueObject[];
  readonly closedOn: string;
};

export class WorkOrderAggregate {
  readonly name!: string;
  readonly process!: string;
  readonly lines!: string[];
  readonly revisions!: DrawingRevisionValueObject[];
  readonly feedback!: FeedbackValueObject[];
  private currentPlan!: PlanEntity;

  constructor(props: WorkOrderParams) {
    validateSchema(this, WorkOrderSchema, props);
  }

  static from({ name, process, lines, plan, revisions, feedback }: WorkOrderRecordParams): WorkOrderAggregate {
    const document = parsePlan(plan);

    return new WorkOrderAggregate({
      name,
      process,
      lines,
      plan: new PlanEntity({
        stages: document.phases.map(({ number, title, proves, tasks }) => new StageEntity({
          number,
          title,
          proves,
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

  release(day: string): void {
    if (this.plan.openQuestions.length)
      throw new WorkOrderException("the plan has open questions");

    this.currentPlan = new PlanEntity({ ...this.plan, releasedOn: day });
  }

  /** The stage to start: only a released plan gives one. */
  stageNumbered(number: number): StageEntity {
    this.requireRelease();

    const stage = this.plan.stageNumbered(number);
    if (!stage) throw new WorkOrderException(`the plan has no phase ${number}`);

    return stage;
  }

  /** The command that checks each module a stage touches, for each workstream it builds there. */
  moduleChecksOf(stage: StageEntity, folders: ModuleFoldersParams): string[] {
    const built = stage.linesBuilt(this.lines);

    return folders.filter(({ line }) => !this.crosses || built.includes(line)).flatMap(({ line, named, modulesFolder }) => {
      const own = this.crosses ? line : undefined;
      const workstreams = stage.workstreamsOf(own).map((workstream) => ` --workstream ${workstream}`);

      return stage.modulesTouched(modulesFolder, this.drawings, own).flatMap((module) => (workstreams.length ? workstreams : [""]).map((workstream) =>
        `pnpm exec factory module check ${module}${workstream}${named ? ` --product ${line}` : ""}`));
    });
  }

  /** The drawings of the products a stage builds whose modules it touches. */
  drawingsOf(stage: StageEntity, folders: ModuleFoldersParams): string[] {
    const lines = this.crosses ? stage.linesBuilt(this.lines) : [undefined];

    return lines.flatMap((line) => {
      const folder = folders.find((held) => !line || held.line === line)?.modulesFolder ?? "";
      const touched = stage.modulesTouched(folder, this.drawings, line);

      return this.drawings.filter((path) => (!line || path.startsWith(`${line}/`)) && touched.includes(path.split("/").at(-2) ?? ""));
    });
  }

  private get drawings(): string[] {
    return this.revisions.map(({ drawing }) => drawing);
  }

  /** A change of one product keeps its modules as they are read; in one of several each drawing is under its product. */
  private get crosses(): boolean {
    return this.lines.length > 1;
  }

  close(day: string): ClosedWorkOrder {
    this.requireRelease();

    return {
      name: this.name,
      process: this.process,
      lines: [...this.lines],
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
