import { indexStanding } from "../../shared/domain/schemas/standing-record.schema.ts";
import { PROCEDURES } from "../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import { OpenSpecAdapter } from "../../shared/infrastructure/adapters/openspec.adapter.ts";
import { capture, INSTALLED, PROJECT_ROOT, SETUP_ASSETS } from "../../shared/infrastructure/adapters/process.adapter.ts";
import { runtime } from "../../shared/infrastructure/adapters/process.adapter.ts";
import { configureMaintenanceController } from "./controllers/maintenance.controller.ts";
import { terminal } from "../../shared/infrastructure/adapters/terminal.adapter.ts";
import { EquipmentInstallationService, SECTION } from "../domain/services/equipment-installation.service.ts";
import { SuspectProcedureService } from "../domain/services/suspect-procedure.service.ts";
import { PLACES } from "../infrastructure/adapter-interfaces/equipment.adapter-interface.ts";
import { EquipmentAdapter } from "../infrastructure/adapters/equipment.adapter.ts";

import type { PlantProducts } from "../../plant-types.ts";
import type { EnvironmentAdapter } from "../../shared/infrastructure/adapters/environment.adapter.ts";

export function composeMaintenance(products: PlantProducts, environment: EnvironmentAdapter) {
  const installation = new EquipmentInstallationService();
  const standardWork = new OpenSpecAdapter(PROJECT_ROOT);

  const resources = new EquipmentAdapter({
    readProcedures: (root) => indexStanding(standardWork.readDocuments(root, PROCEDURES), "Procedure"),
    listProductRoots: async (root) => Object.values((await products.readProjectConfig(root))?.products ?? {}).map((product) => product.root),
    hasWebProduct: async (root) => (await products.projectProducts(root)).some((product) => product.config.platform.name === "web"),
    environment: runtime.environment,
    nodeVersion: runtime.nodeVersion,
    loadEnv: environment.loadEnv,
    run: (command, args, cwd) => capture(command, args, { cwd }),
    withSection: (own, instructions) => installation.withSection(own, instructions),
    pinnedVersion: (command, manifest, lock) => installation.pinnedVersion(command, manifest, lock),
    readRules: async (root) => {
      const named = (await products.projectProducts(root)).map((product) => product.name).filter(Boolean);

      return (named.length ? named : [""]).flatMap((product) => {
        const result = capture("pnpm", ["exec", "factory", "standard", "compare", "--json", ...(product ? ["--product", product] : [])], { cwd: root });
        const last = result.stdout.trim().split("\n").at(-1) ?? "";

        try {
          const records = result.status === 0 ? JSON.parse(last) as unknown : [];

          return Array.isArray(records) ? records.map((record: object) => (product ? { ...record, product } : record)) : [];
        } catch {
          return [];
        }
      });
    },
  });

  const procedures = new SuspectProcedureService();

  const controller = configureMaintenanceController({
    equipment: resources,
    root: PROJECT_ROOT,
    missingPackage: `no installed package found: install one with the agent package manager, so that an agent's skills hold ${SETUP_ASSETS}/${INSTALLED}`,
  }, terminal);

  const maintainEquipment = controller.doctor.bind(controller);

  const installed = { PLACES, readInstalled: resources.readInstalled.bind(resources) };

  const doctor = {
    ...installed, SECTION,
    schemaLinkHolds: resources.schemaLinkHolds.bind(resources),
    unwiredGuards: resources.unwiredGuards.bind(resources),
    pinnedVersion: resources.pinnedVersion.bind(resources),
    withSection: installation.withSection.bind(installation),
    run: maintainEquipment,
  };

  const suspects = {
    codeOf: procedures.codeOf.bind(procedures),
    runsOf: procedures.runsOf.bind(procedures),
    holdingsOf: resources.holdingsOf.bind(resources),
    suspectsOf: procedures.suspectsOf.bind(procedures),
  };

  return { doctor, installed, suspects };
}
