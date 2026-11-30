import type { WriteBoundaryRepositoryInterface } from "../../../../factory/change-control/application/repository-interfaces/write-boundary.repository-interface.ts";
import type { PlantResponse } from "../../../../factory/change-control/domain/schemas/plant.schema.ts";

export class InMemoryWriteBoundaryRepository implements WriteBoundaryRepositoryInterface {
  private boundary!: PlantResponse;

  seed(boundary: PlantResponse): void {
    this.boundary = boundary;
  }

  async getBoundary(): Promise<PlantResponse> {
    return this.boundary;
  }

  findProjectPath(file: string): string | null {
    return file.startsWith("/") || file.startsWith("..") ? null : file;
  }
}
