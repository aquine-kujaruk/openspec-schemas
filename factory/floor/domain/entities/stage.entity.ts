import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { StageSchema, type StageParams } from "../schemas/stage.schema.ts";
import { WorkCenterValueObject } from "../../../shared/domain/value-objects/work-center.value-object.ts";
import type { OperationValueObject } from "../value-objects/operation.value-object.ts";

export class StageEntity {
  readonly number!: number;
  readonly title!: string;
  readonly proves!: string[];
  readonly operations!: OperationValueObject[];

  constructor(props: StageParams) {
    validateSchema(this, StageSchema, props);
  }

  /** The products of the workstreams the phase builds; every one of `lines` when it names none. */
  linesBuilt(lines: string[]): string[] {
    const named = WorkCenterValueObject.linesOf(this.operations.flatMap(({ workCenter }) => workCenter ?? []));

    return named.length ? lines.filter((line) => named.includes(line)) : lines;
  }

  /** The workstreams the phase builds, only those of `line` when it is given. */
  workstreamsOf(line?: string): string[] {
    const centers = this.operations.flatMap(({ workCenter }) => workCenter ? [WorkCenterValueObject.named(workCenter)] : []);

    return [...new Set(centers.filter((center) => !line || center.line === line).map(({ workstream }) => workstream))];
  }

  /** The modules of the phase's paths and of its specs: the ones it names or, when it names none, every one of the change; only those of `line` when it is given. */
  modulesTouched(modulesFolder: string, changeSpecs: string[], line?: string): string[] {
    const folder = modulesFolder.replace(/\/\*$/, "").replace(/\/$/, "");
    const prefix = folder + "/";
    const specs = (this.proves.length ? this.proves : changeSpecs).filter((path) => !line || path.startsWith(`${line}/`));
    const namedInSpecs = specs.map((path) => path.split("/").at(-2));

    const namedInPaths = this.operations.flatMap(({ text }) =>
      [...text.matchAll(/`([^`]+)`/g)].flatMap((match) => {
        const path = match[1]!;
        if (!path.startsWith(prefix)) return [];

        const local = path.slice(prefix.length).split("/");

        return local.length > 1 ? [local[0]] : [];
      }),
    );

    return [...new Set([...namedInSpecs, ...namedInPaths].filter((name): name is string => Boolean(name)))].sort();
  }

  get complete(): boolean {
    return this.operations.every((operation) => operation.done);
  }
}
