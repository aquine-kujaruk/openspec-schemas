import { z } from "zod";
import { StageCertificationSchema } from "../../domain/schemas/certificate.schema.ts";
import { StageRecordSchema, type BuilderCheckoutParams, type StageHoldParams, type StageRecordParams } from "../../domain/schemas/stage-hold.schema.ts";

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

/** What `stage certify --json` prints. */
export const StageCertificationResponseSchema = StageCertificationSchema;
export type StageCertificationResponse = z.infer<typeof StageCertificationResponseSchema>;

export type OpenChangeResponse = {
  name: string;
  planned: boolean;
  /** The fingerprint of its files now, and the one last published or fetched. */
  current: string;
  published: string | null;
};

export type BuilderCheckoutResponse = BuilderCheckoutParams & { session?: string };

export type GateResponse = StageHoldParams;

export interface StageHoldAdapterInterface {
  /** The checkouts of phases open now in the whole repository, with the session that opened each. */
  checkouts(): BuilderCheckoutResponse[];
  /** The gate of a checkout, started in it as when a helper of that session finishes there. */
  gateOf(checkout: string, session: string): GateResponse;
  keepsArtifactsInGithub(): Promise<boolean>;
  openChanges(): Promise<OpenChangeResponse[]>;
  hasCurrentVerification(name: string): Promise<boolean>;
  harnessFindings(): Promise<string[]>;
  readRecord(name: string): Promise<GateRecordResponse | undefined>;
  writeRecord(name: string, record: GateRecordResponse): Promise<void>;
  removeRecord(name: string): Promise<void>;
  /** Certifies a phase through the command that does it, and gives what it answers. */
  certify(name: string, phase: number): Promise<StageCertificationResponse>;
}

export const ApmLockResponseSchema = z.object({
  dependencies: z.array(z.object({
    deployed_file_hashes: z.record(z.string(), z.string()).optional(),
  })).optional(),
});
