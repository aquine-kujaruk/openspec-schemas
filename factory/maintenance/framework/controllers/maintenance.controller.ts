import { BaseController } from "../../../shared/framework/router/index.ts";
import { MaintainEquipmentUseCase } from "../../application/use-cases/maintain-equipment.use-case.ts";
import { FindSuspectProceduresUseCase } from "../../application/use-cases/find-suspect-procedures.use-case.ts";
import { EquipmentRepositoryImplementation } from "../../infrastructure/repository-implementations/equipment.repository-implementation.ts";
import type { EquipmentAdapterInterface } from "../../infrastructure/adapter-interfaces/equipment.adapter-interface.ts";
import { MaintenanceKind } from "../../domain/schemas/maintenance-item.schema.ts";
import type { Terminal } from "../../../shared/domain/schemas/io.schema.ts";

export type MaintenancePorts = {
  equipment: EquipmentAdapterInterface;
  root: string;
  missingPackage: string;
};

let wiring: {
  ports: MaintenancePorts;
  terminal: Terminal;
  maintain: MaintainEquipmentUseCase;
  suspects: FindSuspectProceduresUseCase;
};

export function configureMaintenanceController(ports: MaintenancePorts, terminal: Terminal): typeof MaintenanceController {
  const equipment = new EquipmentRepositoryImplementation(ports.equipment);
  const suspects = new FindSuspectProceduresUseCase(equipment);
  const maintainCase = new MaintainEquipmentUseCase(equipment, suspects);

  wiring = { ports, terminal: terminal, maintain: maintainCase, suspects };

  return MaintenanceController;
}

export class MaintenanceController extends BaseController {
  static findSuspectProcedures(root: string): Promise<string[]> {
    return wiring.suspects.execute(root);
  }

  static async doctor(args: string[]): Promise<number> {
    const report = await wiring.maintain.execute(wiring.ports.root, { fix: args.includes("--fix") });

    if (!report) {
      wiring.terminal.warn(wiring.ports.missingPackage);

      return 2;
    }

    const lacks = report.items.filter(({ kind }) => kind === MaintenanceKind.Missing || kind === MaintenanceKind.Drift);
    const itemsOf = (kind: string) => report.items.filter((item) => item.kind === kind);

    for (const { report: state, requirement, agent, detail } of lacks)
      wiring.terminal.write(`${state}: ${requirement}${agent ? ` for ${agent}` : ""} — ${detail}`);

    if (!lacks.length && !itemsOf(MaintenanceKind.Outdated).length) wiring.terminal.write("nothing is lacking");
    for (const { detail } of itemsOf(MaintenanceKind.Note)) wiring.terminal.write(`note: ${detail}`);
    for (const { detail } of itemsOf(MaintenanceKind.Suspect)) wiring.terminal.write(`suspect: ${detail}`);
    for (const { requirement, detail } of itemsOf(MaintenanceKind.Outdated)) wiring.terminal.write(`outdated: ${requirement} — ${detail}`);

    return report.status;
  }
}
