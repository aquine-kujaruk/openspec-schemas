import type { QualityCertificateAggregate } from "../../domain/aggregates/quality-certificate.aggregate.ts";
import type { WorkCenterParams } from "../../../shared/domain/schemas/work-center.schema.ts";
import type { FinalInspectionParams, GaugeReportParams, LineRunParams, ResourceRunParams } from "../../domain/schemas/inspect-work-order.schema.ts";
import type { E2eResultParams } from "../../domain/schemas/quality-certificate.schema.ts";

export interface FinalInspectionRepositoryInterface {
  loadInspection(name: string): Promise<FinalInspectionParams>;
  runGauges(files: string[]): Promise<GaugeReportParams>;
  runCheck(center: WorkCenterParams): Promise<ResourceRunParams>;
  /** Runs a kind of test in the product the work center belongs to. */
  runTests(kind: "unit" | "integration", center: WorkCenterParams): Promise<ResourceRunParams>;
  /** Whether the generated tests of each product of the change are fresh. */
  checkFreshness(): Promise<LineRunParams[]>;
  /** The checks of each product of the change as a whole. */
  runWholeCheck(): Promise<LineRunParams[]>;
  /** The checks of the modules of each given product, each repeated only when a file it used changed. */
  runModuleChecks(products: string[]): Promise<LineRunParams[]>;
  runEndToEnd(): Promise<E2eResultParams[]>;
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
