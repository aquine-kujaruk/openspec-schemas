import type { PlantResponse } from "../../domain/schemas/plant.schema.ts";

export interface PlantRepositoryInterface {
  readPlant(): Promise<PlantResponse>;
  projectPath(file: string): string | null;
}
