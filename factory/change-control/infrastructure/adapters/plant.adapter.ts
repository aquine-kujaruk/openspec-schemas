import { isAbsolute, relative, resolve } from "node:path";

import {
  PlantResponseSchema,
  type PlantAdapterInterface,
  type PlantConfiguration,
  type PlantResponse,
} from "../adapter-interfaces/plant.adapter-interface.ts";

export class PlantAdapter implements PlantAdapterInterface {
  private readonly location: { root: string; cwd: string };
  private readonly configuration: PlantConfiguration;

  constructor(root: string, cwd: string, configuration: PlantConfiguration) {
    this.location = { root, cwd };
    this.configuration = configuration;
  }

  async readConfiguration(): Promise<PlantResponse> {
    return PlantResponseSchema.parse(this.configuration);
  }

  projectPath(file: string): string | null {
    const { root, cwd } = this.location;
    const path = relative(root, resolve(cwd, file)).split("\\").join("/");

    return path.startsWith("..") || isAbsolute(path) ? null : path;
  }
}
