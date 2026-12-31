
import type { EquipmentRepositoryInterface, MaintenanceOptions } from "../../application/repository-interfaces/equipment.repository-interface.ts";
import type { EquipmentEntity } from "../../domain/entities/equipment.entity.ts";
import type { EquipmentRecordParams } from "../../domain/schemas/equipment.schema.ts";
import { MaintenanceException } from "../../domain/exceptions/maintenance.exceptions.ts";
import type { EquipmentRepairParams } from "../../domain/schemas/equipment-reading.schema.ts";
import type { RuleConformanceParams } from "../../domain/schemas/rule-conformance.schema.ts";
import type { EquipmentAdapterInterface } from "../adapter-interfaces/equipment.adapter-interface.ts";

export class EquipmentRepositoryImplementation implements EquipmentRepositoryInterface {
  private readonly resources: EquipmentAdapterInterface;

  constructor(resources: EquipmentAdapterInterface) {
    this.resources = resources;
  }

  findEquipment(root: string): EquipmentRecordParams | null {
    return this.read(() => this.resources.readInstalled(root) ?? null);
  }

  async inspectEquipment(root: string, equipment: EquipmentEntity, node?: string) {
    return await this.resources.inspectEquipment(root, equipment, node);
  }

  repairEquipment(root: string, equipment: EquipmentEntity, repair: EquipmentRepairParams): void {
    this.read(() => this.resources.repairEquipment(root, equipment, repair));
  }

  async readNotes(root: string, equipment: EquipmentEntity, env?: MaintenanceOptions["env"]) {
    try {
      return await this.resources.readNotes(root, equipment, env);
    } catch (cause) {
      throw new MaintenanceException(cause instanceof Error ? cause.message : String(cause), { cause });
    }
  }

  listProcedures(root: string) {
    return this.read(() => this.resources.listProcedures(root));
  }

  listOwnRules(root: string) {
    return this.read(() => this.resources.listOwnRules(root));
  }

  readHoldings(root: string) {
    return this.resources.readHoldings(root);
  }

  async inferRuleConformance(root: string): Promise<RuleConformanceParams[]> {
    try {
      return await this.resources.readRuleConformance(root);
    } catch (cause) {
      if (cause instanceof MaintenanceException) throw cause;

      throw new MaintenanceException(cause instanceof Error ? cause.message : String(cause), { cause });
    }
  }

  private read<Result>(action: () => Result): Result {
    try {
      return action();
    } catch (cause) {
      throw new MaintenanceException(cause instanceof Error ? cause.message : String(cause), { cause });
    }
  }
}
