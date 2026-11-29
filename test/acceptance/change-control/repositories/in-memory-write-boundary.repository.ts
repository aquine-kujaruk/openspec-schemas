import type { WriteBoundaryRepositoryInterface } from "../../../../factory/change-control/application/repository-interfaces/write-boundary.repository-interface.ts";
import type { WriteBoundaryParams } from "../../../../factory/change-control/domain/schemas/write-boundary.schema.ts";

export class InMemoryWriteBoundaryRepository implements WriteBoundaryRepositoryInterface {
  private boundary!: WriteBoundaryParams;

  seed(boundary: WriteBoundaryParams): void {
    this.boundary = boundary;
  }

  async getBoundary(): Promise<WriteBoundaryParams> {
    return this.boundary;
  }

  findProjectPath(file: string): string | null {
    return file.startsWith("/") || file.startsWith("..") ? null : file;
  }
}
