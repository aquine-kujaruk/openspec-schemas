import { PlantEntity } from "../../../shared/domain/entities/plant.entity.ts";
import type { PlantRepositoryInterface } from "../repository-interfaces/plant.repository-interface.ts";

export class ListStaleModulePackagesUseCase {
  private readonly plants: PlantRepositoryInterface;

  constructor(plants: PlantRepositoryInterface) {
    this.plants = plants;
  }

  async execute(name: string): Promise<string[]> {
    const plant = PlantEntity.from(await this.plants.getPlant());

    return this.plants.staleModulePackages(plant, plant.lineNamed(name));
  }
}
