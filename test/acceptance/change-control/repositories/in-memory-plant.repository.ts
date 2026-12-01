import type { PlantRepositoryInterface } from "../../../../factory/change-control/application/repository-interfaces/plant.repository-interface.ts";
import type { PlantResponse } from "../../../../factory/change-control/domain/schemas/plant.schema.ts";

export class InMemoryPlantRepository implements PlantRepositoryInterface {
  private changes: Record<string, { artifacts: string[]; records: string[] }> = {};
  private plant!: PlantResponse;

  seed(plant: PlantResponse, changes: typeof this.changes = {}): void {
    this.changes = changes;
    this.plant = {
      ...plant,
      lines: plant.lines.map((line) => ({ ...line, legacy: line.legacy ?? false })),
    };
  }

  async readPlant(): Promise<PlantResponse> {
    return this.plant;
  }

  changeDeclaration(name: string) {
    return this.changes[name];
  }

  projectPath(file: string): string | null {
    return file.startsWith("/") || file.startsWith("..") ? null : file;
  }
}
