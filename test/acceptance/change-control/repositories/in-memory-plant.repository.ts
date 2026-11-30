import type { PlantRepositoryInterface } from "../../../../factory/change-control/application/repository-interfaces/plant.repository-interface.ts";
import type { PlantResponse } from "../../../../factory/change-control/domain/schemas/plant.schema.ts";

export class InMemoryPlantRepository implements PlantRepositoryInterface {
  private plant!: PlantResponse;

  seed(plant: PlantResponse): void {
    this.plant = plant;
  }

  async readPlant(): Promise<PlantResponse> {
    return this.plant;
  }

  projectPath(file: string): string | null {
    return file.startsWith("/") || file.startsWith("..") ? null : file;
  }
}
