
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
    const reading = await this.resources.inspectEquipment(root, equipment, node);
    const { declared, unset } = await this.readCheckpoints(root);
    const faults = declared.length ? await this.resources.readCheckpointFaults(declared) : undefined;

    return faults ? { ...reading, checkpoints: { faults, unset } } : reading;
  }

  repairEquipment(root: string, equipment: EquipmentEntity, repair: EquipmentRepairParams): void {
    this.read(() => this.resources.repairEquipment(root, equipment, repair));
  }

  readNotes(root: string, equipment: EquipmentEntity, env?: MaintenanceOptions["env"]) {
    return this.ask(() => this.resources.readNotes(root, equipment, env));
  }

  /** The checkpoints the configuration declares and the variables they need that the environment lacks. */
  readCheckpoints(root: string, env?: MaintenanceOptions["env"]) {
    return this.ask(() => this.resources.readCheckpoints(root, env));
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

  inferRuleConformance(root: string): Promise<RuleConformanceParams[]> {
    return this.ask(() => this.resources.readRuleConformance(root));
  }

  private async ask<Result>(action: () => Promise<Result>): Promise<Result> {
    try {
      return await action();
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
