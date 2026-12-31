import type { FinalInspectionParams, GaugeReportParams, LineRunParams } from "../../domain/schemas/inspect-work-order.schema.ts";

export interface FinalInspectionRepositoryInterface {
  loadInspection(name: string): Promise<FinalInspectionParams>;
  /** Runs the suites that belong to no module. */
  runGauges(files: string[]): Promise<GaugeReportParams>;
  /** Whether the generated tests of each product of the change are fresh. */
  checkFreshness(): Promise<LineRunParams[]>;
  /** The workstream that owns a file the output of `line` names. */
  findWorkstream(file: string, line?: string): Promise<string | undefined>;
  changedPaths(): Promise<string[] | undefined>;
  knownPaths(): Promise<string[] | undefined>;
  /** The given paths that git ignores. */
  ignoredPaths(paths: string[]): Promise<string[]>;
  /** The given paths that exist in the working tree now. */
  presentPaths(paths: string[]): Promise<string[]>;
}
