import type { LineEntity } from "../../../shared/domain/entities/line.entity.ts";
import type { PlantEntity } from "../../../shared/domain/entities/plant.entity.ts";
import type { PlantRecordParams } from "../../../shared/domain/schemas/plant.schema.ts";

export interface PlantRepositoryInterface {
  getPlant(): Promise<PlantRecordParams>;
  prepareModulePackages(plant: PlantEntity, line: LineEntity): Promise<string[]>;
  staleModulePackages(plant: PlantEntity, line: LineEntity): Promise<string[]>;
  prepareRoots(plant: PlantEntity, line: LineEntity): Promise<string[]>;
}
