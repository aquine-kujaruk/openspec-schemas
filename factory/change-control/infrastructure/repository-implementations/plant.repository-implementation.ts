import type { PlantRepositoryInterface } from "../../application/repository-interfaces/plant.repository-interface.ts";
import { ChangeControlException } from "../../domain/exceptions/change-control.exceptions.ts";
import type { CommitPlacesParams } from "../../domain/schemas/commit.schema.ts";
import type { PlantResponse } from "../../domain/schemas/plant.schema.ts";
import type { PlantAdapterInterface } from "../adapter-interfaces/plant.adapter-interface.ts";

export class PlantRepositoryImplementation implements PlantRepositoryInterface {
  private readonly files: PlantAdapterInterface;

  constructor(files: PlantAdapterInterface) {
    this.files = files;
  }

  async readPlant(): Promise<PlantResponse> {
    try {
      const { root, lines, protectedAreas, restrictedAreas } = await this.files.readConfiguration();

      return { root, lines, protectedAreas, restrictedAreas };
    } catch (cause) {
      throw new ChangeControlException("Unable to read the project's write boundaries", { cause });
    }
  }

  async readCommitPlaces(): Promise<CommitPlacesParams> {
    try {
      return await this.files.readCommitPlaces();
    } catch (cause) {
      throw new ChangeControlException("Unable to read the places a commit may add files to", { cause });
    }
  }

  changeDeclaration(name: string) {
    return this.files.changeDeclaration(name);
  }

  projectPath(file: string): string | null {
    return this.files.projectPath(file);
  }
}
