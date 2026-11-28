import type { LintAdapterInterface } from "../adapter-interfaces/lint.adapter-interface.ts";
import type { LineName } from "../../../shared/domain/schemas/line-name.schema.ts";
import type { QualityControlRunRecord } from "../../domain/schemas/quality-control-run.schema.ts";
import type { InspectionRepositoryInterface } from "../../application/repository-interfaces/inspection.repository-interface.ts";

export class InspectionRepositoryImplementation implements InspectionRepositoryInterface {
  private readonly inspect: LintAdapterInterface;

  constructor(inspect: LintAdapterInterface) {
    this.inspect = inspect;
  }

  async inspectLine(line: LineName, scope: readonly string[]): Promise<QualityControlRunRecord> {
    return this.inspect.inspectLine(line, scope);
  }
}
