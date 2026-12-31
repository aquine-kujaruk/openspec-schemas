import { QualityException } from "../exceptions/quality.exceptions.ts";
import type { CellParams, CheckpointRecordParams } from "../schemas/checkpoint.schema.ts";
import type { FinalInspectionParams } from "../schemas/inspect-work-order.schema.ts";

/** How a procedure was treated in one environment, read from its cells. */
export class ProcedureEvidenceValueObject {
  readonly slug!: string;
  readonly env!: string;
  readonly treatment!: "executed" | "reviewed only" | "not executed" | "declined";
  readonly outcome?: "passed" | "failed";

  static from(procedures: FinalInspectionParams["procedures"], cells: CellParams[], record: CheckpointRecordParams | undefined): ProcedureEvidenceValueObject[] {
    throw new QualityException("not built yet");
  }

  /** `<slug>@<environment> step <n>`, the unit of its cells. */
  static unitOf(slug: string, environment: string, step: number): string {
    throw new QualityException("not built yet");
  }
}
