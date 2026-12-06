import type { CommitPlacesParams } from "../../domain/schemas/commit.schema.ts";
import type { PlantResponse } from "../../domain/schemas/plant.schema.ts";

export interface PlantRepositoryInterface {
  changeDeclaration(name: string): { artifacts: string[]; records: string[] } | undefined;
  readPlant(): Promise<PlantResponse>;
  readCommitPlaces(): Promise<CommitPlacesParams>;
  projectPath(file: string): string | null;
}
