import type { GaugeRunRepositoryInterface } from "../repository-interfaces/gauge-run.repository-interface.ts";
import type { InspectionRepositoryInterface } from "../repository-interfaces/inspection.repository-interface.ts";

export class CheckModuleUseCase {
  private readonly inspection: InspectionRepositoryInterface;
  private readonly gauges: GaugeRunRepositoryInterface;

  constructor(repository: InspectionRepositoryInterface, gauges: GaugeRunRepositoryInterface) {
    this.inspection = repository;
    this.gauges = gauges;
  }

  async execute(module: string, modules: string[], args: string[]): Promise<{ exitStatus: 0 | 1 | 2; modules: string[] }> {
    if (!modules.includes(module)) return { exitStatus: 2, modules };
    const scope = ["--module", module];
    const inspected = await this.inspection.inspectLine("", [...scope, ...args]);
    let failed = inspected.exitStatus !== 0;

    for (const kind of ["unit", "integration", "acceptance"]) {
      if (await this.gauges.runGauges([kind, ...scope])) failed = true;
    }

    return { exitStatus: failed ? 1 : 0, modules };
  }
}
