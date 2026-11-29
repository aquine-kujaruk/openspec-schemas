import type { QualityCertificateAggregate } from "../../domain/aggregates/quality-certificate.aggregate.ts";
import type { FinalInspection, GaugeReport, ResourceRun } from "../../domain/schemas/inspect-work-order.schema.ts";
import type { E2eResult } from "../../domain/schemas/quality-certificate.schema.ts";

export interface FinalInspectionRepositoryInterface {
  loadInspection(name: string): Promise<FinalInspection>;
  runGauges(files: string[]): Promise<GaugeReport>;
  runCheck(workstream: string): Promise<ResourceRun>;
  runTests(kind: "unit" | "integration"): Promise<ResourceRun>;
  checkFreshness(): Promise<ResourceRun>;
  runWholeCheck(): Promise<ResourceRun>;
  runEndToEnd(): Promise<E2eResult[]>;
  findWorkstream(file: string): Promise<string | undefined>;
  runAudit(): Promise<string[]>;
  readDigest(name: string): Promise<string>;
  changedPaths(): Promise<string[] | undefined>;
  saveCertificate(certificate: QualityCertificateAggregate): Promise<void>;
}
