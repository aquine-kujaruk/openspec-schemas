import type { EquipmentRepositoryInterface } from "../../../../factory/maintenance/application/repository-interfaces/equipment.repository-interface.ts";
import type { EquipmentEntity } from "../../../../factory/maintenance/domain/entities/equipment.entity.ts";
import { RepairKind, type EquipmentNotesParams, type EquipmentReadingParams, type EquipmentRepairParams } from "../../../../factory/maintenance/domain/schemas/equipment-reading.schema.ts";
import type { EquipmentHoldings, EquipmentProcedureParams } from "../../../../factory/maintenance/domain/schemas/procedure-reading.schema.ts";
import type { EquipmentRecordParams } from "../../../../factory/maintenance/domain/schemas/equipment.schema.ts";
import type { RuleConformanceParams } from "../../../../factory/maintenance/domain/schemas/rule-conformance.schema.ts";
import { EquipmentInstallationService } from "../../../../factory/maintenance/domain/services/equipment-installation.service.ts";

export class InMemoryEquipmentRepository implements EquipmentRepositoryInterface {
  equipment: EquipmentEntity | null = null;
  reading: EquipmentReadingParams = {
    links: [],
    hasDefault: true,
    missingRoots: [],
    declared: {},
    web: false,
    modulePackages: false,
    node: "22.22.3",
    agents: [],
    scratch: { file: ".gitignore", expected: [] },
  };
  defaultSchema?: string;
  lockfileVersion?: string;
  readonly repairs: EquipmentRepairParams[] = [];
  readonly procedures = new Map<string, EquipmentProcedureParams>();
  readonly dotenvKeys = new Set<string>();
  readonly scripts = new Set<string>();
  readonly binaries = new Set<string>();
  readonly files = new Set<string>();
  legacyProducts: string[] = [];
  ruleConformance: RuleConformanceParams[] = [];

  findEquipment(): EquipmentRecordParams | null {
    const found = this.equipment;
    if (!found) return null;

    return {
      installed: {
        package: found.name, version: found.version, command: found.command, agents: found.agents,
        schemas: found.processes, phases: found.workInstructions, instructions: found.instructions,
        guards: found.controls, packageManager: found.packageManager, project: found.project,
      },
      assets: found.assets,
    };
  }

  async inspectEquipment(): Promise<EquipmentReadingParams> {
    return this.reading;
  }

  repairEquipment(_root: string, installed: EquipmentEntity, repair: EquipmentRepairParams): void {
    const { reading } = this;
    this.repairs.push(repair);
    switch (repair.kind) {
      case RepairKind.Pin:
        reading.pinned = installed.version;
        this.lockfileVersion = installed.version;
        break;
      case RepairKind.Link:
        for (const link of reading.links.filter((link) => link.schema === repair.schema))
          link.holds = true;
        break;
      case RepairKind.Default:
        this.defaultSchema = installed.processes[0];
        reading.hasDefault = this.defaultSchema !== undefined;
        break;
      case RepairKind.Roots:
        reading.missingRoots = reading.missingRoots.filter((path) => !repair.paths.includes(path));
        break;
      case RepairKind.Instruction: {
        const agent = reading.agents.find((agent) => agent.instructionFile === repair.file);
        if (agent)
          agent.instructionText = new EquipmentInstallationService().withSection(
            repair.before,
            Object.values(installed.instructions),
          );
        break;
      }
      case RepairKind.Ignore:
        reading.scratch.text = new EquipmentInstallationService().withIgnoreSection(repair.before, reading.scratch.expected);
        break;
    }
  }

  async readNotes(_root: string, _installed: EquipmentEntity, env: Record<string, string | undefined> = {}): Promise<EquipmentNotesParams> {
    return {
      legacyProducts: this.legacyProducts,
      missingKeys: [...this.procedures].flatMap(([slug, { file, keys = [] }]) =>
        keys.filter((name) => !env[name] && !this.dotenvKeys.has(name)).map((name) => ({ name, slug, file })),
      ),
      pendingApprovals: false,
    };
  }

  listProcedures(): Map<string, EquipmentProcedureParams> {
    return this.procedures;
  }

  async readHoldings(): Promise<EquipmentHoldings> {
    return {
      scripts: this.scripts,
      binaries: (name) => this.binaries.has(name),
      file: (path) => this.files.has(path.replace(/^.\//, "")),
    };
  }

  async inferRuleConformance(): Promise<RuleConformanceParams[]> {
    return this.ruleConformance;
  }
}
