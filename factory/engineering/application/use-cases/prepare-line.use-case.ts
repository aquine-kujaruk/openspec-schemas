import { PlantEntity } from "../../../shared/domain/entities/plant.entity.ts";
import type { PlantRepositoryInterface } from "../repository-interfaces/plant.repository-interface.ts";

export class PrepareLineUseCase {
  private readonly plants: PlantRepositoryInterface;

  constructor(plants: PlantRepositoryInterface) {
    this.plants = plants;
  }

  async execute(name: string, check = false): Promise<string[]> {
    const plant = PlantEntity.from(await this.plants.getPlant());

    const line = plant.lineNamed(name);
    if (check) return this.plants.staleModulePackages(plant, line);
    const roots = await this.plants.prepareRoots(plant, line);
    const modules = await this.plants.prepareModulePackages(plant, line);

    return [...roots, ...modules];
  }
}
