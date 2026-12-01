import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { StageSchema, type StageParams } from "../schemas/stage.schema.ts";
import type { OperationValueObject } from "../value-objects/operation.value-object.ts";

export class StageEntity {
  readonly title!: string;
  readonly proves!: string[];
  readonly operations!: OperationValueObject[];

  constructor(props: StageParams) {
    validateSchema(this, StageSchema, props);
  }

  modulesTouched(modulesFolder: string): string[] {
    const folder = modulesFolder.replace(/\/\*$/, "").replace(/\/$/, "");
    const prefix = folder + "/";
    const namedInProofs = this.proves.map((path) => path.split("/").at(-2));

    const namedInPaths = this.operations.flatMap(({ text }) =>
      [...text.matchAll(/`([^`]+)`/g)].flatMap((match) => {
        const path = match[1]!;
        if (!path.startsWith(prefix)) return [];

        const local = path.slice(prefix.length).split("/");

        return local.length > 1 ? [local[0]] : [];
      }),
    );

    return [...new Set([...namedInProofs, ...namedInPaths].filter((name): name is string => Boolean(name)))].sort();
  }

  get complete(): boolean {
    return this.operations.every((operation) => operation.done);
  }
}
