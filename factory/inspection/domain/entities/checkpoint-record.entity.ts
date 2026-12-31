import type { CheckpointDeclaration, ReadingName } from "../../../shared/domain/schemas/line-types.schema.ts";
import { QualityException } from "../exceptions/quality.exceptions.ts";
import type { AuditRunParams, CellParams, CheckpointAttestedParams, CheckpointBasisParams, CheckpointRecordParams, HandedInParams } from "../schemas/checkpoint.schema.ts";

/** One checkpoint of a change: what a commit attests of it and what this checkout keeps of its work. */
export class CheckpointRecordEntity {
  /** basis: what the checkpoint reads as it is now. movedSinceKept: the readings that moved since the basis of the kept record. */
  constructor(props: {
    change: string;
    basis: CheckpointBasisParams;
    declaration: CheckpointDeclaration;
    attested: CheckpointAttestedParams | undefined;
    kept: CheckpointRecordParams | undefined;
    movedSinceKept: ReadingName[];
  }) {
    throw new QualityException("not built yet");
  }

  /** A commit attests it and nothing it reads moved. */
  get current(): boolean {
    throw new QualityException("not built yet");
  }

  get moved(): ReadingName[] {
    throw new QualityException("not built yet");
  }

  /** changed: the files that differ from the basis of the kept record. */
  openCells(cells: CellParams[], changed: string[]): CellParams[] {
    throw new QualityException("not built yet");
  }

  /** lines: how many lines each file it names has; one the checkpoint does not read is absent. */
  take(handed: HandedInParams, cells: CellParams[], lines: Record<string, number>): { record: CheckpointRecordParams; taken: number; refused: string[] } {
    throw new QualityException("not built yet");
  }

  close(cells: CellParams[]): CheckpointRecordParams {
    throw new QualityException("not built yet");
  }

  /** Each warning is a finding not judged, and an incomplete review a failed record. */
  audited(run: AuditRunParams): CheckpointRecordParams {
    throw new QualityException("not built yet");
  }
}
