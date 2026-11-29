import { composeAudit } from "./audit/framework/audit.composition.ts";
import { composeChangeControl } from "./change-control/framework/change-control.composition.ts";
import * as engineering from "./engineering/framework/engineering.composition.ts";
import { composeFloor } from "./floor/framework/floor.composition.ts";
import { composeInspection } from "./inspection/framework/inspection.composition.ts";
import { composeMaintenance } from "./maintenance/framework/maintenance.composition.ts";
import { composePlanning } from "./planning/framework/planning.composition.ts";
import { composeStandardization } from "./standardization/framework/standardization.composition.ts";
import { NotValidatable } from "./planning/domain/exceptions/planning.exceptions.ts";
import { EnvironmentAdapter } from "./shared/infrastructure/adapters/environment.adapter.ts";
import { OpenSpecAdapter } from "./shared/infrastructure/adapters/openspec.adapter.ts";
import { DECISIONS, PROCEDURES } from "./shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import { PROJECT_ROOT } from "./shared/infrastructure/adapters/process.adapter.ts";
import { indexStanding } from "./shared/domain/schemas/standing-record.schema.ts";

export { projectOf } from "./shared/framework/hook-input.ts";
export { graph, listProducts, products, project, schema, schemaYaml, sdkLoadSchema } from "./engineering/framework/engineering.composition.ts";
export type { Schema } from "./engineering/framework/engineering.composition.ts";

const documents = new OpenSpecAdapter(PROJECT_ROOT);
const environment = new EnvironmentAdapter();
const maintenance = composeMaintenance(engineering.products, environment);
engineering.composeEngineering(async () => maintenance.installed.readInstalled(PROJECT_ROOT)?.installed.schemas);
const planning = composePlanning(documents, engineering, environment);

async function knownOrder(root: string, name: string) {
  try {
    return await planning.assess(root, name);
  } catch (failure) {
    if (failure instanceof NotValidatable) return null;

    throw failure;
  }
}

async function findings(name: string) {
  try {
    return (await planning.assess(PROJECT_ROOT, name)).findings;
  } catch (failure) {
    if (failure instanceof NotValidatable) return [{ rule: "not-validatable", message: failure.message }];

    throw failure;
  }
}

const floor = composeFloor(documents, engineering, knownOrder, findings);
const building = floor.buildingWorkOrders.bind(floor);
const recordFeedback = planning.recordFeedback.bind(planning);

const inImplementation = async (root: string, name: string) => (await building(root)).some((order) => order.name === name);

const inspection = composeInspection(documents, engineering, maintenance.doctor, environment, building,
  inImplementation, recordFeedback);

const audit = composeAudit(engineering.project, environment, inspection.exampleFile.parseExampleFile, inspection.judgementCases);
composeStandardization(documents, inspection, findings, recordFeedback, floor.archiveOrder.bind(floor));
composeChangeControl(engineering.products, building);

export const { doctor, suspects } = maintenance;
export const { judgements } = audit;
export const { exampleFile, examples, expectFile, rules, test, sdkArchitecture, sdkExampleArchitecture, sdkExamples, sdkExpectations, sdkRuleIds } = inspection;
export const sdkValidateChange = planning.assess.bind(planning);

export const consolidated = {
  readConsolidated: (root: string) => ({
    decisions: indexStanding(documents.readDocuments(root, DECISIONS), "Decision"),
    procedures: indexStanding(documents.readDocuments(root, PROCEDURES), "Procedure"),
  }),
};

export const merged = {
  async specsAsChangesInImplementationLeaveThem(root: string) {
    const projection = await inspection.projectDrawings(root, (name) => inImplementation(root, name));

    return projection ? { base: projection.root, dispose: projection.dispose } : { base: root, dispose: () => {} };
  },
};
