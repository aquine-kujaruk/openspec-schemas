import type { FinalInspectionRepositoryInterface } from "../../../application/repository-interfaces/final-inspection.repository-interface.ts";
import { QualityException } from "../../../domain/exceptions/quality.exceptions.ts";
import type { FinalInspectionParams, GaugeReportParams, LineRunParams } from "../../../domain/schemas/inspect-work-order.schema.ts";

type Seed = {
  inspection: FinalInspectionParams;
  /** What the suites that belong to no module say when they run. */
  suites?: GaugeReportParams;
  /** The products, or the project, whose generated tests fail. */
  stale?: LineRunParams[];
  /** The workstream of each file, after its product and a colon in a change of several. */
  workstreamOwners?: Map<string, string>;
  changed?: string[];
  known?: string[];
  ignored?: string[];
  present?: string[];
};

const pass: LineRunParams = { status: 0, output: "" };

export class InMemoryFinalInspectionRepository implements FinalInspectionRepositoryInterface {
  private data?: Seed;
  requested: string[] = [];

  seed(data: Seed): void {
    this.data = data;
  }

  async loadInspection(name: string): Promise<FinalInspectionParams> {
    if (this.data?.inspection.name !== name) throw new QualityException(`there is no change ${name}`);

    return this.data.inspection;
  }

  async runGauges(files: string[]): Promise<GaugeReportParams> {
    this.requested = files;

    return this.data?.suites?.filter(({ name }) => files.includes(name)) ?? [];
  }

  async checkFreshness(): Promise<LineRunParams[]> {
    return [pass, ...this.data?.stale ?? []];
  }

  async findWorkstream(file: string, line?: string): Promise<string | undefined> {
    return this.data?.workstreamOwners?.get(line ? `${line}:${file}` : file);
  }

  async changedPaths(): Promise<string[] | undefined> {
    return this.data?.changed;
  }

  async knownPaths(): Promise<string[] | undefined> {
    return this.data?.known;
  }

  async ignoredPaths(paths: string[]): Promise<string[]> {
    return paths.filter((path) => this.data?.ignored?.includes(path));
  }

  async presentPaths(paths: string[]): Promise<string[]> {
    return paths.filter((path) => this.data?.present?.includes(path));
  }
}
