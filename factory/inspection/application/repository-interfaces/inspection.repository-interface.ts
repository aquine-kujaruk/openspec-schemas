import type { LineNameParams } from "../../../shared/domain/schemas/line-name.schema.ts";
import type { QualityControlRunRecordParams } from "../../domain/schemas/quality-control-run.schema.ts";

export interface InspectionRepositoryInterface {
  inspectLine(line: LineNameParams, scope: readonly string[]): Promise<QualityControlRunRecordParams>;
}
