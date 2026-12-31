import { RETIRED_KEY } from "../../../../shared/domain/schemas/review.schema.ts";
import type { EquipmentRepositoryInterface } from "../../../application/repository-interfaces/equipment.repository-interface.ts";
import type { EquipmentEntity } from "../../../domain/entities/equipment.entity.ts";
import { RepairKind, type EquipmentNotesParams, type EquipmentReadingParams, type EquipmentRepairParams } from "../../../domain/schemas/equipment-reading.schema.ts";
import type { EquipmentHoldings, EquipmentProcedureParams } from "../../../domain/schemas/procedure-reading.schema.ts";
import type { EquipmentRecordParams } from "../../../domain/schemas/equipment.schema.ts";
import type { RuleConformanceParams } from "../../../domain/schemas/rule-conformance.schema.ts";
import { EquipmentInstallationService } from "../../../domain/services/equipment-installation.service.ts";

export class InMemoryEquipmentRepository implements EquipmentRepositoryInterface {
  equipment: EquipmentEntity | null = null;
  reading: EquipmentReadingParams = {
    links: [],
    hasDefault: true,
    missingRoots: [],
    declared: {},
    web: false,
    keptChecks: [],
    shallow: false,
    node: "22.22.3",
    agents: [],
    retired: [],
    foreignExecutors: [],
    scratch: { file: ".gitignore", expected: [] },
    environmentFile: { held: false },
    harnessFiles: [],
    leftCheckouts: [],
  };
  defaultSchema?: string;
  lockfileVersion?: string;
  readonly repairs: EquipmentRepairParams[] = [];
  readonly procedures = new Map<string, EquipmentProcedureParams>();
  readonly dotenvKeys = new Set<string>();
  readonly scripts = new Set<string>();
  readonly binaries = new Set<string>();
  readonly files = new Set<string>();
  /** What each instruction file holds, by its path. */
  readonly instructionFiles = new Map<string, string>();
  /** The variables the products read the key of the decision model from. */
  decisionVariables: string[] = [];
  /** What each `.env` holds, by its path. */
  readonly environmentFiles = new Map<string, string>();
  /** The rules the project holds, by their path. */
  readonly rules = new Map<string, string>();
  /** Each branch of a phase left behind, and whether it holds work the change lacks. */
  readonly branches = new Map<string, boolean>();
  legacyProducts: string[] = [];
  ruleConformance: RuleConformanceParams[] = [];

  findEquipment(): EquipmentRecordParams | null {
    const found = this.equipment;
    if (!found) return null;

    return {
      installed: {
        package: found.name, version: found.version, command: found.command, agents: found.agents,
        schemas: found.processes, phases: found.workInstructions, instructions: found.instructions,
        guards: found.controls, builders: found.builders, workflows: found.workflows, claudeCode: found.claudeCode, packageManager: found.packageManager, project: found.project,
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
      case RepairKind.Ignore:
        reading.scratch.text = new EquipmentInstallationService().withIgnoreSection(repair.before, repair.entries);
        break;
      case RepairKind.Environment:
        this.environmentFiles.set(".env", this.environmentFiles.get(repair.from)!);
        reading.environmentFile.held = true;
        break;
      case RepairKind.Target:
        for (const retired of reading.retired.filter(({ name }) => name === repair.agent)) delete retired.targetIn;

        break;
      case RepairKind.Section: {
        const kept = new EquipmentInstallationService().withoutSection(repair.before);
        for (const retired of reading.retired.filter(({ section }) => section?.file === repair.file)) delete retired.section;

        if (kept === undefined) this.instructionFiles.delete(repair.file);
        else this.instructionFiles.set(repair.file, kept);

        break;
      }
      case RepairKind.EmptyGuards:
        for (const retired of reading.retired.filter(({ emptyGuards }) => emptyGuards === repair.file)) delete retired.emptyGuards;

        this.files.delete(repair.file);
        break;
      case RepairKind.KeptChecks:
        reading.keptChecks = reading.keptChecks.filter(({ file }) => !repair.files.includes(file));
        break;
      case RepairKind.HarnessFile:
        for (const { file, expected } of repair.files) {
          const known = reading.harnessFiles.filter((harness) => harness.file !== file);
          const [written] = reading.harnessFiles.filter((harness) => harness.file === file);
          reading.harnessFiles = expected === undefined ? known : [...known, { ...written!, held: expected }];
        }

        break;
      case RepairKind.Checkout:
        reading.leftCheckouts = reading.leftCheckouts.filter(({ checkout }) => checkout !== repair.checkout);
        if (!this.branches.get(repair.branch)) this.branches.delete(repair.branch);

        break;
      case RepairKind.History:
        reading.shallow = false;
        break;
    }
  }

  async readNotes(_root: string, _installed: EquipmentEntity, env: Record<string, string | undefined> = {}): Promise<EquipmentNotesParams> {
    const holds = (name: string) => Boolean(env[name]) || this.dotenvKeys.has(name);

    return {
      legacyProducts: this.legacyProducts,
      decisionKeys: this.decisionVariables.map((variable) => ({ variable, held: holds(variable), retiredHeld: holds(RETIRED_KEY) })),
      missingKeys: [...this.procedures].flatMap(([slug, { file, keys = [] }]) =>
        keys.filter((name) => !holds(name)).map((name) => ({ name, slug, file })),
      ),
      pendingApprovals: false,
    };
  }

  listProcedures(): Map<string, EquipmentProcedureParams> {
    return this.procedures;
  }

  listOwnRules() {
    const { instructions } = this.equipment!;

    return [...this.rules].filter(([file]) => !Object.keys(instructions).some((name) => file.endsWith(`/${name}.md`))).map(([file, body]) => ({ file, body }));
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
