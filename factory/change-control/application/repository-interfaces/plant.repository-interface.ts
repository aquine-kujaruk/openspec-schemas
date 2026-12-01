import type { PlantResponse } from "../../domain/schemas/plant.schema.ts";

export interface PlantRepositoryInterface {
  changeDeclaration(name: string): { artifacts: string[]; records: string[] } | undefined;
  readPlant(): Promise<PlantResponse>;
  projectPath(file: string): string | null;
}
