import { QualityException } from "../../../../factory/inspection/domain/exceptions/quality.exceptions.ts";
import type { FinalInspectionRepositoryInterface } from "../../../../factory/inspection/application/repository-interfaces/final-inspection.repository-interface.ts";
import type { QualityCertificateAggregate } from "../../../../factory/inspection/domain/aggregates/quality-certificate.aggregate.ts";
import type {
  FinalInspectionParams, FindingParams, GaugeReportParams, ResourceRunParams,
} from "../../../../factory/inspection/domain/schemas/inspect-work-order.schema.ts";
import type { E2eResultParams } from "../../../../factory/inspection/domain/schemas/quality-certificate.schema.ts";

type Seed = {
  inspection: FinalInspectionParams;
  gauges: GaugeReportParams;
  checkFailures: Map<string, string>;
  wholeOutput: string;
  workstreamOwners: Map<string, string>;
  endToEnd: E2eResultParams[];
  warnings: string[];
  changed?: string[];
  known?: string[];
  ignored?: string[];
  present?: string[];
  /** The exit code of each command a ticked task names, by command. */
  taskRuns?: Record<string, number>;
};
const pass: ResourceRunParams = { status: 0, output: "" };

export class InMemoryFinalInspectionRepository implements FinalInspectionRepositoryInterface {
  private data!: Seed;
  readonly certificates = new Map<string, QualityCertificateAggregate>();
  readonly findings: FindingParams[] = [];
  requested: string[] = [];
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

  async runCheck(workstream: string): Promise<ResourceRunParams> {
    const output = this.data.checkFailures.get(workstream);
    return output ? { status: 1, output } : pass;
  }

  async runTests(): Promise<ResourceRunParams> {
    return pass;
  }

  async checkFreshness(): Promise<ResourceRunParams> {
    return pass;
  }

  async runWholeCheck(): Promise<ResourceRunParams> {
    return this.data.wholeOutput ? { status: 1, output: this.data.wholeOutput } : pass;
  }

  async runEndToEnd(): Promise<E2eResultParams[]> {
    return this.data.endToEnd;
  }

  async findWorkstream(file: string): Promise<string | undefined> {
    return this.data.workstreamOwners.get(file);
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

  readonly taskCommands: string[] = [];

  async runTaskCommand(command: string): Promise<ResourceRunParams> {
    this.taskCommands.push(command);
    const status = this.data.taskRuns?.[command];

    return status === undefined ? { status: 127, output: `${command}: not found` } : { status, output: "" };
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
