import type { QualityCertificateAggregate } from "../../domain/aggregates/quality-certificate.aggregate.ts";
import type { StageCertificationParams } from "../../domain/schemas/certificate.schema.ts";
import type { FinalInspectionParams, GaugeReportParams, LineRunParams } from "../../domain/schemas/inspect-work-order.schema.ts";

export interface FinalInspectionRepositoryInterface {
  loadInspection(name: string): Promise<FinalInspectionParams>;
  /** Runs the suites that belong to no module. */
  runGauges(files: string[]): Promise<GaugeReportParams>;
  /** Certifies the whole change: what a commit attests runs nothing, and the rest runs once. */
  certifyChange(name: string): Promise<StageCertificationParams>;
  /** Whether the generated tests of each product of the change are fresh. */
  checkFreshness(): Promise<LineRunParams[]>;
  /** The workstream that owns a file the output of `line` names. */
  findWorkstream(file: string, line?: string): Promise<string | undefined>;
  runAudit(): Promise<string[]>;
  readDigest(name: string): Promise<string>;
  changedPaths(): Promise<string[] | undefined>;
  knownPaths(): Promise<string[] | undefined>;
  /** The given paths that git ignores. */
  ignoredPaths(paths: string[]): Promise<string[]>;
  /** The given paths that exist in the working tree now. */
  presentPaths(paths: string[]): Promise<string[]>;
  saveCertificate(certificate: QualityCertificateAggregate): Promise<void>;
}
