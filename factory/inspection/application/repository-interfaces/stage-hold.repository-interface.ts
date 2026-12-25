import type { WorkCenterParams } from "../../../shared/domain/schemas/work-center.schema.ts";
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
  runCheck(stage: BuildingStageParams, center: WorkCenterParams): Promise<ResourceRunParams>;
  /** Runs a kind of test in the product the work center belongs to. */
  runTests(stage: BuildingStageParams, kind: "unit" | "integration" | "acceptance", center: WorkCenterParams): Promise<ResourceRunParams>;
}
