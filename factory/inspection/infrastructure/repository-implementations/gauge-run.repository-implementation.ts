import type { GaugeRunAdapterInterface } from "../adapter-interfaces/gauge-run.adapter-interface.ts";
import type { GaugeRunRepositoryInterface } from "../../application/repository-interfaces/gauge-run.repository-interface.ts";

export class GaugeRunRepositoryImplementation implements GaugeRunRepositoryInterface {
  private readonly run: GaugeRunAdapterInterface;

  constructor(run: GaugeRunAdapterInterface) {
    this.run = run;
  }

  runGauges(args: readonly string[]) {
    return this.run.test([...args]);
  }
}
