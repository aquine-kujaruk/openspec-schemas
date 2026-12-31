import { MaintainEquipmentUseCase } from "./maintenance/application/use-cases/maintain-equipment.use-case.ts";
import { EquipmentInstallationService, SECTION } from "./maintenance/domain/services/equipment-installation.service.ts";
import { SuspectProcedureService } from "./maintenance/domain/services/suspect-procedure.service.ts";
import { EquipmentAdapter, PLACES } from "./maintenance/infrastructure/adapters/equipment.adapter.ts";
import { EquipmentRepositoryImplementation } from "./maintenance/infrastructure/repository-implementations/equipment.repository-implementation.ts";
import { PROJECT_ROOT } from "./shared/infrastructure/adapters/process.adapter.ts";
import { PROCEDURES } from "./shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import { indexStanding } from "./shared/domain/schemas/standing-record.schema.ts";
import { BaseController } from "./shared/framework/router/index.ts";
import { builtProject, documents, isKeptCheck, products } from "./plant.ts";

const equipment = EquipmentAdapter.forProject(products,
  (root) => indexStanding(documents.readDocuments(root, PROCEDURES), "Procedure"), isKeptCheck, builtProject);

const installation = new EquipmentInstallationService();
const procedures = new SuspectProcedureService();

const maintenance = new MaintainEquipmentUseCase(new EquipmentRepositoryImplementation(equipment));
const maintainEquipment = maintenance.execute.bind(maintenance);

export const installed = { PLACES, readInstalled: equipment.readInstalled.bind(equipment) };

export const doctor = {
  ...installed, SECTION,
  schemaLinkHolds: equipment.schemaLinkHolds.bind(equipment),
  unwiredGuards: equipment.unwiredGuards.bind(equipment),
  pinnedVersion: equipment.pinnedVersion.bind(equipment),
  withoutSection: installation.withoutSection.bind(installation),
  run: (args: string[]) => maintainEquipment(PROJECT_ROOT, { fix: args.includes("--fix") }),
};

export const suspects = {
  codeOf: procedures.codeOf.bind(procedures),
  runsOf: procedures.runsOf.bind(procedures),
  holdingsOf: equipment.holdingsOf.bind(equipment),
  suspectsOf: procedures.suspectsOf.bind(procedures),
};

BaseController.register({ doctor, installed, suspects });
