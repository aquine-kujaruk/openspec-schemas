import { QualityException } from "../../../../factory/inspection/domain/exceptions/quality.exceptions.ts";
import type { WorkCenterParams } from "../../../../factory/shared/domain/schemas/work-center.schema.ts";
import type { FinalInspectionRepositoryInterface } from "../../../../factory/inspection/application/repository-interfaces/final-inspection.repository-interface.ts";
import type { QualityCertificateAggregate } from "../../../../factory/inspection/domain/aggregates/quality-certificate.aggregate.ts";
import type {
  FinalInspectionParams, FindingParams, GaugeReportParams, LineRunParams, ResourceRunParams,
} from "../../../../factory/inspection/domain/schemas/inspect-work-order.schema.ts";
import type { E2eResultParams } from "../../../../factory/inspection/domain/schemas/quality-certificate.schema.ts";

type Seed = {
  inspection: FinalInspectionParams;
  gauges: GaugeReportParams;
  checkFailures: Map<string, string>;
  /** The products, or the project, whose whole check or generated tests fail. */
  whole: LineRunParams[];
  stale?: LineRunParams[];
  /** What the checks of the modules answer when one fails. */
  modules?: LineRunParams[];
  /** The workstream of each file, after its product and a colon in a change of several. */
  workstreamOwners: Map<string, string>;
  endToEnd: E2eResultParams[];
  warnings: string[];
  changed?: string[];
  known?: string[];
  ignored?: string[];
  present?: string[];
};
const pass: ResourceRunParams = { status: 0, output: "" };

export class InMemoryFinalInspectionRepository implements FinalInspectionRepositoryInterface {
  private data!: Seed;
  readonly certificates = new Map<string, QualityCertificateAggregate>();
  readonly findings: FindingParams[] = [];
  requested: string[] = [];
  /** The products whose module checks ran, and the kinds of test run over a whole product. */
  readonly checkedModules: string[] = [];
  readonly wholeTests: string[] = [];
  auditUnavailable = false;

  seed(data: Seed): void {
    this.data = data;
  }

  async loadInspection(name: string): Promise<FinalInspectionParams> {
    return { ...this.data.inspection, name };
  }

  async runGauges(files: string[]): Promise<GaugeReportParams> {
    this.requested = files;
    return this.data.gauges.filter(({ name }) => files.includes(name));
  }

  async runCheck({ line, workstream }: WorkCenterParams): Promise<ResourceRunParams> {
    const output = this.data.checkFailures.get(line ? `${line}/${workstream}` : workstream);
    return output ? { status: 1, output } : pass;
  }

  async runTests(kind: "unit" | "integration"): Promise<ResourceRunParams> {
    this.wholeTests.push(kind);
    return pass;
  }

  async runModuleChecks(products: string[]): Promise<LineRunParams[]> {
    this.checkedModules.push(...products);
    return [pass, ...this.data.modules ?? []];
  }

  async checkFreshness(): Promise<LineRunParams[]> {
    return [pass, ...this.data.stale ?? []];
  }

  async runWholeCheck(): Promise<LineRunParams[]> {
    return [pass, ...this.data.whole];
  }

  async runEndToEnd(): Promise<E2eResultParams[]> {
    return this.data.endToEnd;
  }

  async findWorkstream(file: string, line?: string): Promise<string | undefined> {
    return this.data.workstreamOwners.get(line ? `${line}:${file}` : file);
  }

  async runAudit(): Promise<string[]> {
    if (this.auditUnavailable) throw new QualityException("incomplete: the model failed", { cause: this.auditUnavailable });
    return this.data.warnings;
  }

  async changedPaths(): Promise<string[] | undefined> {
    return this.data.changed;
  }

  async knownPaths(): Promise<string[] | undefined> {
    return this.data.known;
  }

  async ignoredPaths(paths: string[]): Promise<string[]> {
    return paths.filter((path) => this.data.ignored?.includes(path));
  }

  async presentPaths(paths: string[]): Promise<string[]> {
    return paths.filter((path) => this.data.present?.includes(path));
  }

  async readDigest(name: string): Promise<string> {
    return `digest of ${name}`;
  }

  readonly verification = new Map<string, string>();
  readonly evidenceFiles = new Map<string, QualityCertificateAggregate>();

  async saveCertificate(certificate: QualityCertificateAggregate): Promise<void> {
    this.certificates.set(certificate.workOrder, certificate);
    this.evidenceFiles.set(`temporary/${certificate.workOrder}/evidence.md`, certificate);

    if (certificate.verdict === "verified") this.verification.set(certificate.workOrder, certificate.digest);
    else this.verification.delete(certificate.workOrder);
  }

  async raiseFeedback(_name: string, finding: FindingParams): Promise<void> {
    this.findings.push(finding);
  }
}
