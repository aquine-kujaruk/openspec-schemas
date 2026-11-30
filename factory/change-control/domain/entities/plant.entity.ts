import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { PlantSchema, type PlantParams } from "../schemas/plant.schema.ts";
import type { LineEntity } from "./line.entity.ts";

export class PlantEntity {
  readonly root!: string;
  readonly lines!: LineEntity[];

  constructor(props: PlantParams) {
    validateSchema(this, PlantSchema, props);
  }

  manufactureAt(path: string): { line?: LineEntity } | undefined {
    if (!this.lines.some(({ name }) => name !== "")) {
      return this.lines[0]?.makes(path) ? {} : undefined;
    }

    const line = this.lines.filter((line) => line.occupies(path))
      .sort((left, right) => right.folder.length - left.folder.length)[0];

    return line ? { line } : undefined;
  }
}
