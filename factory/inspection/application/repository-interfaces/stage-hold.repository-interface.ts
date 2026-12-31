import type { StageCertificationParams } from "../../domain/schemas/certificate.schema.ts";
import type { BuilderCheckoutParams, StageHoldParams, StageRecordParams } from "../../domain/schemas/stage-hold.schema.ts";

export interface StageHoldRepositoryInterface {
  hasCurrentVerification(name: string): Promise<boolean>;
  listHarnessFindings(): Promise<string[]>;
  /** The open changes of this checkout GitHub lacks something of; none when they live in the folder. */
  listUnpublished(): Promise<string[]>;
  readRecord(name: string): Promise<StageRecordParams>;
  saveRecord(name: string, record: StageRecordParams): Promise<void>;
  /** The checkouts of phases a session opened and that exist now. */
  checkoutsOf(session: string): Promise<BuilderCheckoutParams[]>;
  /** What the gate of that checkout answers a helper that is about to finish in it. */
  holdIn(checkout: BuilderCheckoutParams, session: string): Promise<StageHoldParams>;
  resetRecord(name: string): Promise<void>;
  /** Certifies a phase of the change: its zones that are not current run, and what passes is remembered or attested. */
  certifyStage(name: string, phase: number): Promise<StageCertificationParams>;
}
