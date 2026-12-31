import type { EquipmentEntity } from "../../domain/entities/equipment.entity.ts";
import type { EquipmentRecordParams } from "../../domain/schemas/equipment.schema.ts";
import type { EquipmentNotesParams, EquipmentReadingParams, EquipmentRepairParams } from "../../domain/schemas/equipment-reading.schema.ts";
import type { EquipmentHoldings, EquipmentProcedureParams, InstructionTextParams } from "../../domain/schemas/procedure-reading.schema.ts";
import type { RuleConformanceParams } from "../../domain/schemas/rule-conformance.schema.ts";

export type MaintenanceOptions = {
  fix?: boolean;
  env?: Record<string, string | undefined>;
  node?: string;
};

export interface EquipmentRepositoryInterface {
  findEquipment(root: string): EquipmentRecordParams | null;
  inspectEquipment(root: string, equipment: EquipmentEntity, node?: string): Promise<EquipmentReadingParams>;
  repairEquipment(root: string, equipment: EquipmentEntity, repair: EquipmentRepairParams): void;
  readNotes(root: string, equipment: EquipmentEntity, env?: MaintenanceOptions["env"]): Promise<EquipmentNotesParams>;
  listProcedures(root: string): Map<string, EquipmentProcedureParams>;
  /** The rules of the harness the project wrote itself. */
  listOwnRules(root: string): Pick<InstructionTextParams, "file" | "body">[];
  readHoldings(root: string): Promise<EquipmentHoldings>;
  inferRuleConformance(root: string): Promise<RuleConformanceParams[]>;
}
