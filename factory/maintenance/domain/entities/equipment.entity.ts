import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import type { ProcessNameParams } from "../../../shared/domain/schemas/process-name.schema.ts";
import { EquipmentRecordSchema, EquipmentSchema, type EquipmentParams, type EquipmentRecordParams } from "../schemas/equipment.schema.ts";

export class EquipmentEntity {
  readonly name!: string;
  readonly version!: string;
  readonly processes!: ProcessNameParams[];
  readonly workInstructions!: string[];
  readonly controls!: string[];
  readonly command!: string;
  readonly assets!: string;
  readonly agents!: string[];
  readonly instructions!: Record<string, string>;
  readonly packageManager!: EquipmentParams["packageManager"];
  readonly project!: EquipmentParams["project"];

  constructor(props: EquipmentParams) {
    validateSchema(this, EquipmentSchema, props);
  }

  static from(record: EquipmentRecordParams): EquipmentEntity {
    const { installed, assets } = EquipmentRecordSchema.parse(record);

    return new EquipmentEntity({
      name: installed.package,
      version: installed.version,
      processes: installed.schemas,
      workInstructions: installed.phases,
      controls: installed.guards,
      command: installed.command,
      assets,
      agents: installed.agents,
      instructions: installed.instructions,
      packageManager: installed.packageManager,
      project: installed.project,
    });
  }
}
