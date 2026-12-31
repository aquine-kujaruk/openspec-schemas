import { z } from "zod";
import { StageRecordSchema, type BuildingStageParams, type StageRecordParams } from "../../domain/schemas/stage-hold.schema.ts";

export type BuildingRecord = BuildingStageParams;

/** The hold record as read back from the factory state: its owner session and the wait its main agent declared stay in it. */
export const GateRecordResponseSchema = StageRecordSchema.pick({
  phase: true,
  number: true,
  failures: true,
  waitingFor: true,
  findings: true,
  owner: true,
  awaiting: true,
});

export type GateRecordResponse = StageRecordParams;

export type OpenChangeResponse = {
  name: string;
  planned: boolean;
  /** The fingerprint of its files now, and the one last published or fetched. */
  current: string;
  published: string | null;
};

export interface StageHoldAdapterInterface {
  keepsArtifactsInGithub(): Promise<boolean>;
  openChanges(): Promise<OpenChangeResponse[]>;
  hasCurrentVerification(name: string): Promise<boolean>;
  harnessFindings(): Promise<string[]>;
  readRecord(name: string): Promise<GateRecordResponse | undefined>;
  writeRecord(name: string, record: GateRecordResponse): Promise<void>;
  removeRecord(name: string): Promise<void>;
  /** Runs a command in the product `line`, or in the one of the stage when none is given. */
  run(stage: BuildingRecord, args: string[], line?: string): Promise<{ status: number | null; output: string }>;
}

export const ApmLockResponseSchema = z.object({
  dependencies: z.array(z.object({
    deployed_file_hashes: z.record(z.string(), z.string()).optional(),
  })).optional(),
});
