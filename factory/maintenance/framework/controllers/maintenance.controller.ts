import { BaseController } from "../../../shared/framework/router/index.ts";
import { MaintainEquipmentUseCase } from "../../application/use-cases/maintain-equipment.use-case.ts";
import { FindSuspectProceduresUseCase } from "../../application/use-cases/find-suspect-procedures.use-case.ts";
import { EquipmentRepositoryImplementation } from "../../infrastructure/repository-implementations/equipment.repository-implementation.ts";
import type { EquipmentAdapterInterface } from "../../infrastructure/adapter-interfaces/equipment.adapter-interface.ts";
import { MaintenanceKind } from "../../domain/schemas/maintenance-item.schema.ts";
import type { Io } from "../../../shared/domain/schemas/io.schema.ts";

export type MaintenancePorts = {
  equipment: EquipmentAdapterInterface;
  root: string;
  missingPackage: string;
};

let wiring: {
  ports: MaintenancePorts;
  io: Io;
  maintain: MaintainEquipmentUseCase;
  suspects: FindSuspectProceduresUseCase;
};

export function configureMaintenanceController(ports: MaintenancePorts, io: Io): typeof MaintenanceController {
  const equipment = new EquipmentRepositoryImplementation(ports.equipment);
  const suspects = new FindSuspectProceduresUseCase(equipment);
  const maintainCase = new MaintainEquipmentUseCase(equipment, suspects);

  wiring = { ports, io, maintain: maintainCase, suspects };

  return MaintenanceController;
}

export class MaintenanceController extends BaseController {
  static findSuspectProcedures(root: string): Promise<string[]> {
    return wiring.suspects.execute(root);
  }

  static async doctor(args: string[]): Promise<number> {
    const report = await wiring.maintain.execute(wiring.ports.root, { fix: args.includes("--fix") });

    if (!report) {
      wiring.io.warn(wiring.ports.missingPackage);

      return 2;
    }

    const lacks = report.items.filter(({ kind }) => kind === MaintenanceKind.Missing || kind === MaintenanceKind.Drift);
    const of = (kind: string) => report.items.filter((item) => item.kind === kind);

    for (const { report: state, requirement, agent, detail } of lacks)
      wiring.io.write(`${state}: ${requirement}${agent ? ` for ${agent}` : ""} — ${detail}`);

    if (!lacks.length && !of(MaintenanceKind.Outdated).length) wiring.io.write("nothing is lacking");
    for (const { detail } of of(MaintenanceKind.Note)) wiring.io.write(`note: ${detail}`);
    for (const { detail } of of(MaintenanceKind.Suspect)) wiring.io.write(`suspect: ${detail}`);
    for (const { requirement, detail } of of(MaintenanceKind.Outdated)) wiring.io.write(`outdated: ${requirement} — ${detail}`);

    return report.status;
  }
}
