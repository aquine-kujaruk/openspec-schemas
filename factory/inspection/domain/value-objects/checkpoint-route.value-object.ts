import type { DeclaredCheckpointParams } from "../../../shared/domain/schemas/configuration.schema.ts";
import type { CheckpointDeclaration } from "../../../shared/domain/schemas/line-types.schema.ts";
import { QualityException } from "../exceptions/quality.exceptions.ts";
import type { CheckpointFaultParams } from "../schemas/checkpoint.schema.ts";

/** The checkpoints of a change, the shipped ones and the project's own, and which waits for which. */
export class CheckpointRouteValueObject {
  readonly checkpoints!: CheckpointDeclaration[];

  static from(input: { shipped: CheckpointDeclaration[]; declared: DeclaredCheckpointParams[] }): CheckpointRouteValueObject {
    throw new QualityException("not built yet");
  }

  get faults(): CheckpointFaultParams[] {
    throw new QualityException("not built yet");
  }

  mayRun(held: string[]): string[] {
    throw new QualityException("not built yet");
  }
}
