import type { ResourceRunParams } from "../../domain/schemas/inspect-work-order.schema.ts";
import type { BuildingStageParams, StageRecordParams } from "../../domain/schemas/stage-hold.schema.ts";

export interface StageHoldRepositoryInterface {
  hasCurrentVerification(name: string): Promise<boolean>;
  listHarnessFindings(): Promise<string[]>;
  /** The open changes of this checkout GitHub lacks something of; none when they live in the folder. */
  listUnpublished(): Promise<string[]>;
  readRecord(name: string): Promise<StageRecordParams>;
  saveRecord(name: string, record: StageRecordParams): Promise<void>;
  resetRecord(name: string): Promise<void>;
  runCheck(stage: BuildingStageParams, workstream: string): Promise<ResourceRunParams>;
  runTests(stage: BuildingStageParams, kind: "unit" | "integration" | "acceptance"): Promise<ResourceRunParams>;
}
