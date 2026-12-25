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

  get verdict(): InspectionVerdictParams {
    return this.unproved.length || this.unprovedTasks.length || this.failing.length || this.unexercised.length || this.review.state === AuditStateSchema.enum.incomplete ? "not verified" : "verified";
  }

  /** One finding per failure, the unproved scenarios on the workstream that proves their spec. */
  feedbackFindings(proverOf: (spec: string) => string): FindingParams[] {
    const source = "the verify phase";
    const { failing, unproved, unexercised, unprovedTasks } = this;

    const proving = [...new Set(unproved.map(({ spec }) => proverOf(spec)))]
      .filter((prover) => !failing.some(({ workstream }) => workstream === prover))
      .map((prover) => ({
        source, names: prover,
        findings: unproved.filter(({ spec }) => proverOf(spec) === prover)
          .map(({ spec, scenario, result }) => `${spec}: ${scenario || "no generated test ran"} ${result}`),
      }));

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
