import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";

import type {
  Options,
  TopologyParams,
  Workstream,
  WorkstreamDeclaration,
} from "../../../shared/domain/schemas/line-types.schema.ts";

import type { ProcessNameParams } from "../../../shared/domain/schemas/process-name.schema.ts";
import { WorkCenterEntity } from "../entities/work-center.entity.ts";
import { EngineeringException } from "../exceptions/engineering.exceptions.ts";
import { ProcessRecordSchema, ProcessSchema, type ProcessParams, type ProcessRecordParams } from "../schemas/process.schema.ts";
import { PartValueObject } from "../value-objects/part.value-object.ts";
import { StandardValueObject } from "../value-objects/standard.value-object.ts";
import type { WorkCenterIdParams } from "../schemas/work-center-id.schema.ts";
import type { FoldersParams } from "../schemas/process.schema.ts";

export class ProcessAggregate {
  readonly name!: ProcessNameParams;
  readonly base?: ProcessNameParams;
  readonly description?: string;
  readonly pilot?: WorkCenterIdParams;
  readonly workCenters!: WorkCenterEntity[];

  constructor(props: ProcessParams) {
    validateSchema(this, ProcessSchema, props);
  }

  static from(record: ProcessRecordParams): ProcessAggregate {
    const { name, base, description, pilot, workCenters } = ProcessRecordSchema.parse(record);

    return new ProcessAggregate({
      name,
      base: base || undefined,
      description,
      pilot: pilot || undefined,
      workCenters: workCenters.map((center) => new WorkCenterEntity({
        id: center.id,
        waitsFor: center.waitsFor,
        parts: center.parts.map((part) => new PartValueObject({
          name: part.name,
          standards: part.standards.map((standard) => new StandardValueObject(standard)),
        })),
      })),
    });
  }

  static ofTopology(name: ProcessNameParams, topology: TopologyParams): ProcessAggregate {
    return new ProcessAggregate({
      name,
      workCenters: Object.entries(topology).map(
        ([id, { dependsOn }]) => new WorkCenterEntity({ id, parts: [], waitsFor: dependsOn }),
      ),
    });
  }

  static loadWorkstreams(
    declarations: Record<string, WorkstreamDeclaration>,
    folders: FoldersParams,
    topology: TopologyParams,
    options: Options,
  ): Workstream[] {
    const errors: string[] = [];

    for (const id of Object.keys(folders)) {
      if (!declarations[id]) errors.push(`workstream ${id}: its folder has no registered workstream.ts`);
      if (!topology[id]) errors.push(`workstream ${id}: the configuration's workstreams section does not list it`);
    }

    for (const id of Object.keys(topology))
      if (!folders[id]) errors.push(`workstream ${id}: configured, but it has no folder`);

    const unknown = Object.entries(topology).flatMap(([id, { dependsOn }]) =>
      dependsOn.filter((declaration) => !topology[declaration]).map((declaration) => `workstream ${id} depends on ${declaration}, which is no workstream`),
    );

    errors.push(...unknown);

    const workstreams: Workstream[] = Object.entries(declarations).map(([id, declaration]) => ({
      id,
      layers: declaration.layers(options),
      checks: declaration.checks ?? [],
      dependsOn: topology[id]?.dependsOn ?? [],
    }));

    const owners = new Map<string, string[]>();

    for (const workstream of workstreams)
      for (const eachLayer of workstream.layers) owners.set(eachLayer.name, [...(owners.get(eachLayer.name) ?? []), workstream.id]);

    for (const [layer, ids] of owners)
      if (ids.length > 1) errors.push(`layer ${layer}: claimed by ${ids.join(", ")}`);

    for (const [id, { layerFiles }] of Object.entries(folders))
      for (const layer of layerFiles)
        if (!owners.has(layer)) errors.push(`layer ${layer}: ${id}/${layer}.rules.ts is owned by no workstream`);

    const cycle = unknown.length ? undefined : ProcessAggregate.ofTopology("workstreams", topology).cycle();
    if (cycle) errors.push(`workstream cycle: ${cycle.join(" → ")}`);
    if (errors.length) throw new EngineeringException(`the implementer does not load:\n  ${errors.join("\n  ")}`);

    return workstreams;
  }

  private static ofWorkstreams(workstreams: Workstream[]): ProcessAggregate {
    return ProcessAggregate.ofTopology(
      "workstreams",
      Object.fromEntries(workstreams.map((workstream) => [workstream.id, { dependsOn: workstream.dependsOn }])),
    );
  }

  static upstream(workstreams: Workstream[], id: string): string[] {
    return ProcessAggregate.ofWorkstreams(workstreams).prerequisites(id).map((center) => center.id);
  }

  static runOrder(workstreams: Workstream[]): string[] {
    return ProcessAggregate.ofWorkstreams(workstreams).executionOrder().map((center) => center.id);
  }

  static mayRunTogether(workstreams: Workstream[], firstId: string, secondId: string): boolean {
    return ProcessAggregate.ofWorkstreams(workstreams).mayRunTogether(firstId, secondId);
  }

  static ownerOf(workstreams: Workstream[], layer: string): Workstream | undefined {
    return workstreams.find((workstream) => workstream.layers.some((eachLayer) => eachLayer.name === layer));
  }

  static withUpstream(workstreams: Workstream[], id: string): Workstream[] {
    const ids = new Set([id, ...ProcessAggregate.upstream(workstreams, id)]);

    return workstreams.filter((workstream) => ids.has(workstream.id));
  }

  cycle(): string[] | undefined {
    const done = new Set<string>();

    const visit = (center: WorkCenterEntity, path: string[]): string[] | undefined => {
      if (done.has(center.id)) return undefined;
      const index = path.indexOf(center.id);
      if (index !== -1) return [...path.slice(index), center.id];

      for (const id of center.waitsFor) {
        const found = visit(this.workCenter(id), [...path, center.id]);
        if (found) return found;
      }

      done.add(center.id);

      return undefined;
    };

    for (const center of this.workCenters) {
      const found = visit(center, []);
      if (found) return found;
    }

    return undefined;
  }

  executionOrder(): WorkCenterEntity[] {
    const cycle = this.cycle();
    if (cycle) throw new EngineeringException(`Work centers form a cycle at ${cycle[0]}`);
    const ordered = new Set<WorkCenterEntity>();

    const visit = (center: WorkCenterEntity): void => {
      if (ordered.has(center)) return;
      for (const id of center.waitsFor) visit(this.workCenter(id));
      ordered.add(center);
    };

    for (const center of this.workCenters) visit(center);

    return [...ordered];
  }

  prerequisites(id: WorkCenterIdParams): WorkCenterEntity[] {
    const upstream = new Set<WorkCenterEntity>();

    const collect = (center: WorkCenterEntity): void => {
      for (const dependencyId of center.waitsFor) {
        const dependency = this.workCenter(dependencyId);
        if (upstream.has(dependency)) continue;
        upstream.add(dependency);
        collect(dependency);
      }
    };

    collect(this.workCenter(id));

    return this.executionOrder().filter((center) => upstream.has(center));
  }

  mayRunTogether(left: WorkCenterIdParams, right: WorkCenterIdParams): boolean {
    const earlier = this.workCenter(left);
    const later = this.workCenter(right);

    return !this.prerequisites(left).includes(later) && !this.prerequisites(right).includes(earlier);
  }

  private workCenter(id: WorkCenterIdParams): WorkCenterEntity {
    const center = this.workCenters.find((current) => current.id === id);
    if (!center) throw new EngineeringException(`Unknown work center ${id}`);

    return center;
  }
}
