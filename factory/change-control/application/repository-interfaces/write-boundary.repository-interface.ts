import type { PlantResponse } from "../../domain/schemas/plant.schema.ts";

export interface WriteBoundaryRepositoryInterface {
  getBoundary(): Promise<PlantResponse>;
  findProjectPath(file: string): string | null;
}
