import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import type { RefusalParams } from "../schemas/authorization.schema.ts";

import {
  PathKind,
  WriteBoundaryAggregateSchema,
  type PathResolutionParams,
  type ReleasedWorkOrderParams,
  type WriteBoundaryParams,
  type WriteBoundaryAggregateParams,
} from "../schemas/write-boundary.schema.ts";

import { AuthorizationValueObject } from "../value-objects/authorization.value-object.ts";
import { ProtectedAreaValueObject } from "../value-objects/protected-area.value-object.ts";
import { RestrictedAreaValueObject } from "../value-objects/restricted-area.value-object.ts";

import { PlantEntity } from "../entities/plant.entity.ts";
import { LineEntity } from "../entities/line.entity.ts";
import { WorkOrderEntity } from "../entities/work-order.entity.ts";

export class WriteBoundaryAggregate {
  readonly plant!: PlantEntity;
  readonly protectedAreas!: ProtectedAreaValueObject[];
  readonly restrictedAreas!: RestrictedAreaValueObject[];

  constructor(props: WriteBoundaryAggregateParams) {
    validateSchema(this, WriteBoundaryAggregateSchema, props);
  }

  static from(record: WriteBoundaryParams): WriteBoundaryAggregate {
    return new WriteBoundaryAggregate({
      plant: new PlantEntity({ root: record.root, lines: record.lines.map((line) => new LineEntity(line)) }),
      protectedAreas: record.protectedAreas.map((area) => new ProtectedAreaValueObject(area)),
      restrictedAreas: record.restrictedAreas.map((area) => new RestrictedAreaValueObject(area)),
    });
  }

  needsReleasedWorkOrders(paths: string[]): boolean {
    return paths.some((path) => {
      const { kind } = this.resolve(path);

      return kind === PathKind.Product || kind === PathKind.Restricted;
    });
  }

  authorize(paths: string[], started: ReleasedWorkOrderParams[]): AuthorizationValueObject {
    const released = started.map((order) => new WorkOrderEntity(order));
    const refusals = paths.flatMap((path) => this.refusalOf(path, released) ?? []);
    const part = refusals.find((refusal) => refusal.part)?.part;
    const blockedBy = this.protectedAreas.find(({ name }) => name === part);

    return new AuthorizationValueObject({ blockedBy, refusals });
  }

  private refusalOf(path: string, started: WorkOrderEntity[]): RefusalParams | undefined {
    const resolution = this.resolve(path);

    if (resolution.kind === PathKind.Harness) return this.harnessRefusal(path, resolution.area);

    if (resolution.kind === PathKind.Restricted) return this.restrictedRefusal(path, resolution.area, started);

    if (resolution.kind === PathKind.Outside) return undefined;

    return this.productRefusal(path, started, resolution.line);
  }

  private resolve(path: string): PathResolutionParams {
    const protectedArea = this.protectedAreas.find((area) => area.covers(path));
    if (protectedArea) return { kind: PathKind.Harness, area: protectedArea };

    const restrictedArea = this.restrictedAreas.find((area) => area.covers(path));
    if (restrictedArea) return { kind: PathKind.Restricted, area: restrictedArea };

    const line = this.plant.manufactureAt(path);

    return line ? { kind: PathKind.Product, ...line } : { kind: PathKind.Outside };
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

  private productRefusal(path: string, started: WorkOrderEntity[], line?: LineEntity): RefusalParams | undefined {
    const admitted = started.some((order) => order.admits(line));

    return admitted ? undefined : { path, reason: WriteBoundaryAggregate.refusalFor(path, started, line) };
  }

  private static refusalFor(path: string, started: WorkOrderEntity[], line?: LineEntity): string {
    if (!started.length)
      return `${path} is product code and no change is in implementation: start with the \`plan\` phase, and write product code through the \`implement\` phase once validation reports the change ready`;

    const listed = started.map(({ name, line, process }) =>
      `${name}, ${line ? `product ${line}, ` : ""}${process}`,
    ).join("; ");

    if (line)
      return `${path} belongs to the product ${line.name}, and no change of that product is in implementation (${listed}): a product's folder opens only to a change of that product, opened by the \`plan\` phase`;

    return `${path} is product code and the change in implementation (${listed}) was made with a schema that builds none: product code is written through a change of a schema that has workstreams, opened by the \`plan\` phase`;
  }
}
