import { OUTSIDE_THE_KINDS } from "../../../shared/domain/schemas/module-roots.schema.ts";
import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import type { RefusalParams } from "../schemas/authorization.schema.ts";
import type { CommitPlacesParams, IncomingFileParams } from "../schemas/commit.schema.ts";
import { ChangeFileService } from "../services/change-file.service.ts";

import {
  PathKind,
  type PathResolutionParams,
  PlantSchema,
  type PlantParams,
  type PlantResponse,
} from "../schemas/plant.schema.ts";

import { AuthorizationValueObject } from "../value-objects/authorization.value-object.ts";
import { ProtectedAreaValueObject } from "../value-objects/protected-area.value-object.ts";
import { RestrictedAreaValueObject } from "../value-objects/restricted-area.value-object.ts";

import type { WorkOrderParams } from "../schemas/work-order.schema.ts";

import { LineEntity } from "../entities/line.entity.ts";
import { WorkOrderEntity } from "../entities/work-order.entity.ts";

export class PlantAggregate {
  private readonly root!: string;
  private readonly lines!: LineEntity[];
  private readonly protectedAreas!: ProtectedAreaValueObject[];
  private readonly restrictedAreas!: RestrictedAreaValueObject[];

  private constructor(props: PlantParams) {
    validateSchema(this, PlantSchema, props);
  }

  static from(response: PlantResponse): PlantAggregate {
    return new PlantAggregate({
      root: response.root,
      lines: response.lines.map((line) => new LineEntity(line)),
      protectedAreas: response.protectedAreas.map((area) => new ProtectedAreaValueObject(area)),
      restrictedAreas: response.restrictedAreas.map((area) => new RestrictedAreaValueObject(area)),
    });
  }

  needsReleasedWorkOrders(paths: string[]): boolean {
    return paths.some((path) => {
      const { kind } = this.resolve(path);

      if (kind === PathKind.Outside) return this.leavesOut(path);

      return kind !== PathKind.Harness;
    });
  }

  authorize(paths: string[], started: WorkOrderParams[]): AuthorizationValueObject {
    const released = started.map((order) => new WorkOrderEntity(order));
    const refusals = paths.flatMap((path) => this.refusalOf(path, released) ?? []);
    const part = refusals.find((refusal) => refusal.part)?.part;
    const blockedBy = this.protectedAreas.find(({ name }) => name === part);

    return new AuthorizationValueObject({ blockedBy, refusals });
  }

  /** One refusal per incoming file that is scratch, forced, or in no place; files under `openspec/changes/<name>/` outside `archive/` are left to the use case. */
  admitToHistory(files: IncomingFileParams[], places: CommitPlacesParams): AuthorizationValueObject {
    const changeFiles = new ChangeFileService();

    const refusals = files.flatMap(({ path, forced }): RefusalParams[] => {
      if (PlantAggregate.isScratch(path, places.scratch))
        return [{ path, reason: `\`${path}\` is tool scratch output and never enters the history: leave it out of the commit (\`git restore --staged ${path}\`) and delete it. Never bypass this guard.` }];

      if (forced)
        return [{ path, reason: `\`${path}\` is ignored by the project and never enters the history: leave it out of the commit (\`git restore --staged ${path}\`) and never add it by force. Never bypass this guard.` }];

      if (changeFiles.fileOf(path) || this.places(path, places)) return [];

      return [changeFiles.unplaced(path)];
    });

    return new AuthorizationValueObject({ refusals });
  }

  private places(path: string, places: CommitPlacesParams): boolean {
    if (this.resolve(path).kind !== PathKind.Outside) return true;
    const name = path.split("/").at(-1);

    const standard = places.standard.some((entry) => entry.includes("/") ? path === entry : name === entry);
    const within = (root: string) => path === root || path.startsWith(`${root}/`);

    return standard || places.committable.some(({ paths }) => paths.some((root) => within(root.replace(/\/+$/, ""))));
  }

  private static isScratch(path: string, scratch: string[]): boolean {
    const segments = path.split("/");

    return scratch.some((entry) => segments.includes(entry.replace(/\/+$/, "")));
  }

  private refusalOf(path: string, started: WorkOrderEntity[]): RefusalParams | undefined {
    const resolution = this.resolve(path);

    if (resolution.kind === PathKind.Harness) return this.harnessRefusal(path, resolution.area);

    if (this.occupant(path)?.strays(path)) return this.strayTestRefusal(path);

    if (resolution.kind === PathKind.Restricted) return this.restrictedRefusal(path, resolution.area, started);

    const line = resolution.kind === PathKind.Product ? resolution.line : undefined;

    // Without declared products any change opens an ignored test, even one inside a root of the product.
    if (!line && this.leavesOut(path)) return this.ignoredTestRefusal(path, started);

    if (resolution.kind === PathKind.Outside) return undefined;

    return this.productRefusal(path, started, line);
  }

  private leavesOut(path: string): boolean {
    return this.occupant(path)?.leavesOut(path) ?? false;
  }

  private resolve(path: string): PathResolutionParams {
    const protectedArea = this.protectedAreas.find((area) => area.covers(path));
    if (protectedArea) return { kind: PathKind.Harness, area: protectedArea };

    const line = this.manufactureAt(path);
    const restrictedArea = this.restrictedAreas.find((area) => area.covers(path));
    if (restrictedArea && !line?.line?.legacy) return { kind: PathKind.Restricted, area: restrictedArea };

    return line ? { kind: PathKind.Product, ...line } : { kind: PathKind.Outside };
  }

  private manufactureAt(path: string): { line?: LineEntity } | undefined {
    if (!this.lines.some(({ name }) => name !== "")) {
      return this.lines[0]?.makes(path) ? {} : undefined;
    }

    const line = this.occupant(path);

    return line ? { line } : undefined;
  }

  /** The line whose folder holds `path`: the innermost one when a folder holds another. */
  private occupant(path: string): LineEntity | undefined {
    return this.lines.filter((line) => line.occupies(path))
      .sort((left, right) => right.folder.length - left.folder.length)[0];
  }

  private strayTestRefusal(path: string): RefusalParams {
    return {
      path,
      reason: `${path} is a test, or supports one, in the place and the form of no kind of its product (a unit, acceptance, integration or end-to-end test in the test root of its kind inside a module, or a fixture of one of them), or it configures a test runner the product does not use: it is not written. ${OUTSIDE_THE_KINDS}`,
    };
  }

  private harnessRefusal(path: string, area: ProtectedAreaValueObject): RefusalParams {
    return {
      path, part: area.name,
      reason: `${path} belongs to the harness (${area.name}) and an agent never writes it: ${area.guidance}`,
    };
  }

  private restrictedRefusal(path: string, area: RestrictedAreaValueObject, started: WorkOrderEntity[]): RefusalParams | undefined {
    if (started.length) return undefined;

    return {
      path,
      reason: `${path} belongs to ${area.name} and no change is in implementation: start with the \`plan\` phase. ${area.guidance}`,
    };
  }

  private ignoredTestRefusal(path: string, started: WorkOrderEntity[]): RefusalParams | undefined {
    if (started.length) return undefined;

    return { path, reason: `${path} is a test in a path the product ignores and no change is in implementation: start with the \`plan\` phase` };
  }

  private productRefusal(path: string, started: WorkOrderEntity[], line?: LineEntity): RefusalParams | undefined {
    const admitted = started.some((order) => order.admits(line));

    return admitted ? undefined : { path, reason: PlantAggregate.refusalFor(path, started, line) };
  }

  private static refusalFor(path: string, started: WorkOrderEntity[], line?: LineEntity): string {
    if (line?.legacy)
      return `${path} belongs to ${line.name}. ${line.name} is legacy: only a change that names it and builds no product code opens it; its migration ends by deleting it`;

    if (!started.length)
      return `${path} is product code and no change is in implementation: start with the \`plan\` phase, and write product code through the \`implement\` phase once validation reports the change ready`;

    const listed = started.map(({ name, lines, process }) =>
      `${name}, ${lines.length ? `product${lines.length > 1 ? "s" : ""} ${lines.join(", ")}, ` : ""}${process}`,
    ).join("; ");

    if (line)
      return `${path} belongs to the product ${line.name}, and no change of that product is in implementation (${listed}): a product's folder opens only to a change of that product, opened by the \`plan\` phase`;

    return `${path} is product code and the change in implementation (${listed}) was made with a schema that builds none: product code is written through a change of a schema that has workstreams, opened by the \`plan\` phase`;
  }
}
