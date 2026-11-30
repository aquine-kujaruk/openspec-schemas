import { z } from "zod";

export type BuildingRecord = {
  name: string;
  process: string;
  line?: string;
  pendingFeedback?: boolean;
  phases: { title: string; tasks: { done: boolean; text?: string; workstream?: string }[] }[];
};

export const GateRecordResponseSchema = z.object({
  phase: z.string().optional(),
  failures: z.number(),
  waitingFor: z.enum(["the agent", "the person"]),
  findings: z.array(z.string()),
});

export type GateRecordResponse = z.infer<typeof GateRecordResponseSchema>;

export interface StageHoldAdapterInterface {
  hasCurrentVerification(name: string): Promise<boolean>;
  harnessFindings(): Promise<string[]>;
  readRecord(name: string): Promise<GateRecordResponse | undefined>;
  writeRecord(name: string, record: GateRecordResponse): Promise<void>;
  removeRecord(name: string): Promise<void>;
  run(stage: BuildingRecord, args: string[]): Promise<{ status: number | null; output: string }>;
}
