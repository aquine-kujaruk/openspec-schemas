import { z } from "zod";
import { StageRecordSchema, type BuildingStageParams, type StageRecordParams } from "../../domain/schemas/stage-hold.schema.ts";

export type BuildingRecord = BuildingStageParams;

export const GateRecordResponseSchema = StageRecordSchema;
export type GateRecordResponse = StageRecordParams;

export interface StageHoldAdapterInterface {
  hasCurrentVerification(name: string): Promise<boolean>;
  harnessFindings(): Promise<string[]>;
  readRecord(name: string): Promise<GateRecordResponse | undefined>;
  writeRecord(name: string, record: GateRecordResponse): Promise<void>;
  removeRecord(name: string): Promise<void>;
  run(stage: BuildingRecord, args: string[]): Promise<{ status: number | null; output: string }>;
}

export const ApmLockResponseSchema = z.object({
  dependencies: z.array(z.object({
    deployed_file_hashes: z.record(z.string(), z.string()).optional(),
  })).optional(),
});
