import { BaseController, type CliRequest } from "../../../shared/framework/router/index.ts";
import { MaintainEquipmentUseCase } from "../../application/use-cases/maintain-equipment.use-case.ts";
import { FindSuspectProceduresUseCase } from "../../application/use-cases/find-suspect-procedures.use-case.ts";
import { EquipmentRepositoryImplementation } from "../../infrastructure/repository-implementations/equipment.repository-implementation.ts";
import { EquipmentAdapter } from "../../infrastructure/adapters/equipment.adapter.ts";
import { MaintenanceKind } from "../../domain/schemas/maintenance-item.schema.ts";
import type { ControllerResult } from "../../../shared/framework/router/controller-result.ts";
import type { PlantBuiltProject, PlantCheckpointFaults, PlantIsKeptCheck, PlantProducts } from "../../../plant-types.ts";
import { indexStanding } from "../../../shared/domain/schemas/standing-record.schema.ts";
import { PROCEDURES } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import { OpenSpecAdapter } from "../../../shared/infrastructure/adapters/openspec.adapter.ts";
import { INSTALLED, SETUP_ASSETS } from "../../../shared/infrastructure/adapters/process.adapter.ts";

export class MaintenanceController extends BaseController {
  static async findSuspectProcedures(request: CliRequest): Promise<ControllerResult<string[]>> {
    const root = request.workingDirectory;
    const suspects = new FindSuspectProceduresUseCase(new EquipmentRepositoryImplementation(this.equipment(root)));

    return { data: await suspects.execute(root) };
  }

  static async doctor(request: CliRequest): Promise<ControllerResult> {
    const root = request.workingDirectory;
    const maintain = new MaintainEquipmentUseCase(new EquipmentRepositoryImplementation(this.equipment(root)));
    const data = await maintain.execute(root, { fix: request.args.includes("--fix") });
    if (!data) return { failure: { kind: "invalid", message: this.missingPackage() } };

    const lacks = data.items.filter(({ kind }) => kind === MaintenanceKind.Missing || kind === MaintenanceKind.Drift);
    const itemsOf = (kind: string) => data.items.filter((item) => item.kind === kind);

    const lines = lacks.map(({ report: state, requirement, agent, detail }) =>
      `${state}: ${requirement}${agent ? ` for ${agent}` : ""} — ${detail}`,
    );

    if (!lacks.length && !itemsOf(MaintenanceKind.Outdated).length) lines.push("nothing is lacking");
    for (const { detail } of itemsOf(MaintenanceKind.Note)) lines.push(`note: ${detail}`);
    for (const { detail } of itemsOf(MaintenanceKind.Suspect)) lines.push(`suspect: ${detail}`);
    for (const { requirement, detail } of itemsOf(MaintenanceKind.Outdated)) lines.push(`outdated: ${requirement} — ${detail}`);

    return data.status === 0 ? { data, lines } : { data, lines, failure: { kind: "broken", message: "" } };
  }

  private static equipment(root: string): EquipmentAdapter {
    const standardWork = new OpenSpecAdapter(root);

    return EquipmentAdapter.forProject(this.plant<PlantProducts>("products"),
      (project) => indexStanding(standardWork.readDocuments(project, PROCEDURES), "Procedure"), this.plant<PlantIsKeptCheck>("isKeptCheck"),
      this.plant<PlantBuiltProject>("builtProject"), this.plant<PlantCheckpointFaults>("checkpointFaults"));
  }

  private static missingPackage(): string {
    return `no installed package found: install one with the agent package manager, so that an agent's skills hold ${SETUP_ASSETS}/${INSTALLED}`;
  }
}
