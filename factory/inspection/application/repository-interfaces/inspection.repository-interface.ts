import type { QualityControlRunRecordParams } from "../../domain/schemas/quality-control-run.schema.ts";

export interface InspectionRepositoryInterface {
  inspectLine(line: string, scope: readonly string[]): Promise<QualityControlRunRecordParams>;
}
