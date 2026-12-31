import { QualityException } from "../../../domain/exceptions/quality.exceptions.ts";
import type { FinalInspectionRepositoryInterface } from "../../../application/repository-interfaces/final-inspection.repository-interface.ts";
import type { QualityCertificateAggregate } from "../../../domain/aggregates/quality-certificate.aggregate.ts";

import type { StageCertificationParams } from "../../../domain/schemas/certificate.schema.ts";
import type { FinalInspectionParams, FindingParams, GaugeReportParams, LineRunParams } from "../../../domain/schemas/inspect-work-order.schema.ts";
import { certifyOver } from "../certified-product.fixture.ts";
import { InMemoryCertificateRepository } from "./in-memory-certificate.repository.ts";

type Seed = {
  inspection: FinalInspectionParams;
  /** What the suites that belong to no module say when they run. */
  suites: GaugeReportParams;
  /** The products, or the project, whose generated tests fail. */
  stale?: LineRunParams[];
  /** The workstream of each file, after its product and a colon in a change of several. */
  workstreamOwners: Map<string, string>;
  warnings: string[];
  changed?: string[];
  known?: string[];
  ignored?: string[];
  present?: string[];
};

const pass: LineRunParams = { status: 0, output: "" };

export class InMemoryFinalInspectionRepository implements FinalInspectionRepositoryInterface {
  private data!: Seed;
  readonly certificates = new Map<string, QualityCertificateAggregate>();
  /** The zones of the change and what attests them. */
  readonly zones = new InMemoryCertificateRepository();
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

    return this.data.suites.filter(({ name }) => files.includes(name));
  }

  async certifyChange(name: string): Promise<StageCertificationParams> {
    return certifyOver(this.zones, name);
  }

  async checkFreshness(): Promise<LineRunParams[]> {
    return [pass, ...this.data.stale ?? []];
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
