import type { CheckpointRecordEntity } from "../entities/checkpoint-record.entity.ts";
import { QualityException } from "../exceptions/quality.exceptions.ts";
import type { CheckpointReadingParams, RaisedParams } from "../schemas/checkpoint.schema.ts";
import type { CheckpointRouteValueObject } from "../value-objects/checkpoint-route.value-object.ts";

/** The checkpoints of a change as they stand, and the verdict they come to. */
export class VerificationAggregate {
  static from(input: { change: string; route: CheckpointRouteValueObject; records: CheckpointRecordEntity[]; open: Record<string, number>; notes: Record<string, string> }): VerificationAggregate {
    throw new QualityException("not built yet");
  }

  get verdict(): "verified" | "not verified" {
    throw new QualityException("not built yet");
  }

  get readings(): CheckpointReadingParams[] {
    throw new QualityException("not built yet");
  }

  raisedBy(ownerOf: (file: string) => { phase?: number; workstream: string } | undefined): RaisedParams[] {
    throw new QualityException("not built yet");
  }
}
