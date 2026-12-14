import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { AuditStateSchema, QualityCertificateSchema, type InspectionVerdictParams, type QualityCertificateParams } from "../schemas/quality-certificate.schema.ts";
import type { FindingParams } from "../schemas/inspect-work-order.schema.ts";
import type { ScenarioResultValueObject } from "../value-objects/scenario-result.value-object.ts";
import type { TaskProofParams } from "../schemas/task-proof.schema.ts";
import { TaskProofValueObject } from "../value-objects/task-proof.value-object.ts";

export class QualityCertificateAggregate {
  readonly workOrder!: string;
  readonly digest!: string;
  readonly scenarios!: ScenarioResultValueObject[];
  readonly failing!: QualityCertificateParams["failing"];
  readonly review!: QualityCertificateParams["review"];
  readonly procedures!: QualityCertificateParams["procedures"];
  readonly e2e?: QualityCertificateParams["e2e"];
  readonly tasks!: TaskProofParams[];

  constructor(props: QualityCertificateParams) {
    validateSchema(this, QualityCertificateSchema, props);
  }

  get change(): string {
    return this.workOrder;
  }

  get unproved(): ScenarioResultValueObject[] {
    return this.scenarios.filter((scenario) => scenario.result !== "passed");
  }

  get unexercised(): QualityCertificateParams["procedures"] {
    return this.procedures.filter((entry) => entry.treatment === "not executed" || entry.outcome === "failed");
  }

  get unprovedTasks(): TaskProofValueObject[] {
    return this.tasks.map((task) => new TaskProofValueObject(task)).filter((task) => !task.proved);
  }

  /** The tasks line and one line per unproved task; empty when no ticked task names a path. */
  get taskReport(): string[] {
    if (!this.tasks.length) return [];

    const unproved = this.unprovedTasks;

    return [
      `- tasks: ${this.tasks.length - unproved.length} of ${this.tasks.length} ticked task(s) proved`,
      ...unproved.map(({ task, unchanged }) => `  unproved: ${task} · unchanged ${unchanged.map((path) => `\`${path}\``).join(", ")}`),
    ];
  }

  get verdict(): InspectionVerdictParams {
    return this.unproved.length || this.unprovedTasks.length || this.failing.length || this.unexercised.length || this.review.state === AuditStateSchema.enum.incomplete ? "not verified" : "verified";
  }

  feedbackFindings(prover: string): FindingParams[] {
    const source = "the verify phase";
    const { failing, unproved, unexercised, unprovedTasks } = this;

    const proving = unproved.length && !failing.some(({ workstream }) => workstream === prover)
      ? [{
          source, names: prover,
          findings: unproved.map(({ spec, scenario, result }) => `${spec}: ${scenario || "no generated test ran"} ${result}`),
        }]
      : [];

    return [
      ...failing.map(({ workstream, output }) => ({ source, names: workstream, findings: [output] })),
      ...proving,
      ...unexercised.map(({ slug, env, outcome }) => ({
        source, names: slug,
        findings: [outcome === "failed"
          ? `the procedure ${slug} failed its verification step in ${env}`
          : `the procedure ${slug} was not executed in ${env}`],
      })),
      ...unprovedTasks.map(({ task, workstream, unchanged }) => ({
        source, names: workstream ?? this.change,
        findings: [`the ticked task "${task}" names ${unchanged.map((path) => `\`${path}\``).join(", ")}, which did not change on the branch: do the task or correct the plan through feedback`],
      })),
    ];
  }
}
