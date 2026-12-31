import type { DeclaredCheckpointParams } from "../../../shared/domain/schemas/configuration.schema.ts";
import type { CheckpointDeclaration, CheckpointRun, FamilyDeclaration, ReadingName } from "../../../shared/domain/schemas/line-types.schema.ts";
import type { StageCertificationParams } from "../../domain/schemas/certificate.schema.ts";
import type { AuditRunParams, CellParams, CheckpointAttestedParams, CheckpointBasisParams, CheckpointRecordParams, VerdictParams } from "../../domain/schemas/checkpoint.schema.ts";

export interface CheckpointRepositoryInterface {
  declaredFor(change: string): Promise<{ shipped: CheckpointDeclaration[]; declared: DeclaredCheckpointParams[]; families: FamilyDeclaration[] }>;
  basisOf(change: string, reads: ReadingName[]): Promise<CheckpointBasisParams>;
  attestedOf(change: string, declaration: CheckpointDeclaration): Promise<CheckpointAttestedParams | undefined>;
  movedSince(change: string, basis: CheckpointBasisParams, reads: ReadingName[]): Promise<ReadingName[]>;
  /** Those files, and what they import, that differ now. */
  changedSince(basis: CheckpointBasisParams, files: string[]): Promise<string[]>;
  cellsOf(change: string, declaration: CheckpointDeclaration): Promise<CellParams[]>;
  keptOf(change: string, checkpoint: string): Promise<CheckpointRecordParams | undefined>;
  /** Keeps it in the factory state of the checkout. */
  keep(record: CheckpointRecordParams): Promise<void>;
  /** Reads the kept record, edits it and keeps it with no other writer between: several finders hand in at once. */
  update(change: string, checkpoint: string, edit: (kept: CheckpointRecordParams | undefined) => CheckpointRecordParams): Promise<CheckpointRecordParams>;
  linesOf(change: string, declaration: CheckpointDeclaration, files: string[]): Promise<Record<string, number>>;
  /** Writes a commit with no file, for a record that passed; refused while a file it reads is not committed. */
  attest(record: CheckpointRecordParams): Promise<{ commit: string } | { refused: string[] }>;
  certify(change: string, options: { checkOnly: boolean }): Promise<StageCertificationParams>;
  runCommand(run: Extract<CheckpointRun, { kind: "command" }>): Promise<{ status: number | null; output: string; lacking: string[] }>;
  runAudit(change: string): Promise<AuditRunParams>;
  ownerOf(change: string, file: string): Promise<{ phase?: number; workstream: string } | undefined>;
  writeEvidence(verdict: VerdictParams, records: CheckpointRecordParams[]): Promise<string>;
  drop(change: string): Promise<void>;
}
