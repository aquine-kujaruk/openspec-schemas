import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import type { CellParams, CheckpointRecordParams } from "../schemas/checkpoint.schema.ts";
import type { FinalInspectionParams } from "../schemas/inspect-work-order.schema.ts";
import { ProcedureEvidenceSchema, type ProcedureEvidenceParams } from "../schemas/quality-certificate.schema.ts";

/** The environments where a procedure may be walked. */
const WALKED = ["local", "sandbox"];
const UNIT = /^(.+)@([^@\s]+) step \d+$/;

/** How a procedure was treated in one environment, read from its cells. */
export class ProcedureEvidenceValueObject {
  readonly slug!: string;
  readonly env!: string;
  readonly treatment!: ProcedureEvidenceParams["treatment"];
  readonly outcome?: ProcedureEvidenceParams["outcome"];

  constructor(props: ProcedureEvidenceParams) {
    validateSchema(this, ProcedureEvidenceSchema, props);
  }

  static from(procedures: FinalInspectionParams["procedures"], cells: CellParams[], record: CheckpointRecordParams | undefined): ProcedureEvidenceValueObject[] {
    return procedures.flatMap(({ slug, environments, declined }) => environments.map((env) => {
      if (!WALKED.includes(env)) return new ProcedureEvidenceValueObject({ slug, env, treatment: "reviewed only" });

      const own = cells.filter(({ unit }) => unit.startsWith(`${slug}@${env} step `)).map(({ cell }) => cell);
      const executed = own.length > 0 && own.every((cell) => record?.cells.some((answered) => answered.cell === cell));
      const found = (record?.findings ?? []).filter(({ cell, round, verdict }) => own.includes(cell) && round === record?.round && verdict !== "refuted");
      const failed = found.some(({ verdict }) => verdict === "stands");
      const outcome = failed ? "failed" : executed && !found.length ? "passed" : undefined;

      return new ProcedureEvidenceValueObject({ slug, env, treatment: executed ? "executed" : declined ? "declined" : "not executed", ...(outcome ? { outcome } : {}) });
    }));
  }

  /** It may be walked, and a step of it has no answer. */
  get isUnwalked(): boolean {
    return this.treatment === "not executed";
  }

  /** `<slug>@<environment> step <n>`, the unit of its cells. */
  static unitOf(slug: string, environment: string, step: number): string {
    return `${slug}@${environment} step ${step}`;
  }

  /** The procedure whose step a unit is; undefined for a unit of another kind. */
  static slugOf(unit: string): string | undefined {
    return UNIT.exec(unit)?.[1];
  }
}
