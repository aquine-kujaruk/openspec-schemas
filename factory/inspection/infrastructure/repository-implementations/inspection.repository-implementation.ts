import type { LintAdapterInterface } from "../adapter-interfaces/lint.adapter-interface.ts";
import type { LineNameParams } from "../../../shared/domain/schemas/line-name.schema.ts";
import type { QualityControlRunRecordParams } from "../../domain/schemas/quality-control-run.schema.ts";
import type { InspectionRepositoryInterface } from "../../application/repository-interfaces/inspection.repository-interface.ts";

export class InspectionRepositoryImplementation implements InspectionRepositoryInterface {
  private readonly inspect: LintAdapterInterface;

  constructor(inspect: LintAdapterInterface) {
    this.inspect = inspect;
  }

  async inspectLine(line: LineNameParams, scope: readonly string[]): Promise<QualityControlRunRecordParams> {
    return this.inspect.inspectLine(line, scope);
  }
}
