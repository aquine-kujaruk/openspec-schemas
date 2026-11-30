import { join } from "node:path";
import { AuditFunnelService } from "./audit/domain/services/audit-funnel.service.ts";
import { AuditRubricService } from "./audit/domain/services/audit-rubric.service.ts";
import { AuditAdapter } from "./audit/infrastructure/adapters/audit.adapter.ts";
import { DecisionModelAdapter } from "./shared/infrastructure/adapters/decision-model.adapter.ts";
import * as engineering from "./engineering/framework/engineering.composition.ts";
import { composeFloor } from "./floor/framework/floor.composition.ts";
import { composeInspection } from "./inspection/framework/inspection.composition.ts";
import { composeMaintenance } from "./maintenance/framework/maintenance.composition.ts";
import { composePlanning } from "./planning/framework/planning.composition.ts";
import { NotValidatable } from "./planning/domain/exceptions/planning.exceptions.ts";
import { EnvironmentAdapter } from "./shared/infrastructure/adapters/environment.adapter.ts";
import { OpenSpecAdapter } from "./shared/infrastructure/adapters/openspec.adapter.ts";
import { DECISIONS, PROCEDURES } from "./shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import { PROJECT_ROOT, runtime } from "./shared/infrastructure/adapters/process.adapter.ts";
import { indexStanding } from "./shared/domain/schemas/standing-record.schema.ts";
import { BaseController } from "./shared/framework/router/index.ts";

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

/** The rubric evidence of one layer's examples, as `factory expect` and the layers' rubric tests measure it. */
export function judgements(layer: string, dir: string) {
  const { project } = engineering;
  const config = project.config.review;
  const key = environment.loadEnv(PROJECT_ROOT, runtime.environment())[config.keyVariable];
  const client = key ? new DecisionModelAdapter({ key, model: config.model }) : undefined;
  const adapter = new AuditAdapter(async () => new Map(), () => null);

  const rows = new AuditRubricService().loadDocuments(
    adapter.listRubrics(PROJECT_ROOT, project.RUBRICS), adapter.listPackageNames(PROJECT_ROOT),
  );

  return inspection.judgementCases({
    layer, dir, model: config.model,
    cases: inspection.exampleFile.parseExampleFile(join(dir, layer + ".examples.md")).rubric,
    questions: new Map(rows.filter((row) => row.verdict === "accepted").map((row) => [row.id, AuditFunnelService.questionOf(row)])),
    ask: client && (async (state, question) => {
      const answers = await client.ask(state, [{ name: "violation", instructions: question, excerpt: state }]);

      return answers.get("violation") ?? NaN;
    }),
  });
}

BaseController.register({
  readEvidence: inspection.readEvidence, digestOf: inspection.digestOf, findings, recordFeedback, archiveOrder: floor.archiveOrder.bind(floor),
});

BaseController.register({ products: engineering.products, project: engineering.project, buildingWorkOrders: building });

export const { doctor, suspects } = maintenance;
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
