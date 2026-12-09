import type { QualityCertificateAggregate } from "../../domain/aggregates/quality-certificate.aggregate.ts";
import type { FinalInspectionParams, GaugeReportParams, ResourceRunParams } from "../../domain/schemas/inspect-work-order.schema.ts";
import type { E2eResultParams } from "../../domain/schemas/quality-certificate.schema.ts";

export interface FinalInspectionRepositoryInterface {
  loadInspection(name: string): Promise<FinalInspectionParams>;
  runGauges(files: string[]): Promise<GaugeReportParams>;
  runCheck(workstream: string): Promise<ResourceRunParams>;
  runTests(kind: "unit" | "integration"): Promise<ResourceRunParams>;
  checkFreshness(): Promise<ResourceRunParams>;
  runWholeCheck(): Promise<ResourceRunParams>;
  runEndToEnd(): Promise<E2eResultParams[]>;
  findWorkstream(file: string): Promise<string | undefined>;
  runAudit(): Promise<string[]>;
  readDigest(name: string): Promise<string>;
  changedPaths(): Promise<string[] | undefined>;
  knownPaths(): Promise<string[] | undefined>;
  /** The given paths that git ignores. */
  ignoredPaths(paths: string[]): Promise<string[]>;
  /** The given paths that exist in the working tree now. */
  presentPaths(paths: string[]): Promise<string[]>;
  /** Runs a command a ticked task names, from the root of the repository. */
  runTaskCommand(command: string): Promise<ResourceRunParams>;
  saveCertificate(certificate: QualityCertificateAggregate): Promise<void>;
}
