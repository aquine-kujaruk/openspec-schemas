import type { WriteBoundaryParams } from "../../domain/schemas/write-boundary.schema.ts";

export interface WriteBoundaryRepositoryInterface {
  getBoundary(): Promise<WriteBoundaryParams>;
  findProjectPath(file: string): string | null;
}
