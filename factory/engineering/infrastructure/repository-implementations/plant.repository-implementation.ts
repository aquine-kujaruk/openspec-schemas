import type { LineEntity } from "../../../shared/domain/entities/line.entity.ts";
import type { PlantEntity } from "../../../shared/domain/entities/plant.entity.ts";
import type { PlantRecordParams } from "../../../shared/domain/schemas/plant.schema.ts";

import type { PlantRepositoryInterface } from "../../application/repository-interfaces/plant.repository-interface.ts";
import { EngineeringException } from "../../domain/exceptions/engineering.exceptions.ts";
import type { PlantAdapterInterface } from "../adapter-interfaces/plant.adapter-interface.ts";

export class PlantRepositoryImplementation implements PlantRepositoryInterface {
  private readonly records: PlantAdapterInterface;

  constructor(records: PlantAdapterInterface) {
    this.records = records;
  }

  async getPlant(): Promise<PlantRecordParams> {
    try {
      return await this.records.readPlant();
    } catch (cause) {
      throw new EngineeringException("The plant configuration could not be loaded", { cause });
    }
  }

  async prepareModulePackages(plant: PlantEntity, line: LineEntity): Promise<string[]> {
    try {
      return await this.records.prepareModulePackages(plant.root, line.name, line.roots);
    } catch (cause) {
      throw new EngineeringException("The module packages could not be prepared", { cause });
    }
  }

  async staleModulePackages(plant: PlantEntity, line: LineEntity): Promise<string[]> {
    try {
      return await this.records.staleModulePackages(plant.root, line.name, line.roots);
    } catch (cause) {
      throw new EngineeringException("The module packages could not be checked", { cause });
    }
  }

  async prepareRoots(plant: PlantEntity, line: LineEntity): Promise<string[]> {
    try {
      return await this.records.prepareRoots(plant.root, line.roots);
    } catch (cause) {
      throw new EngineeringException("The line could not be prepared", { cause });
    }
  }
}
