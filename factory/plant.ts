import type { Workstream } from "./shared/domain/schemas/line-types.schema.ts";
import { validatorModuleResponseSchema } from "./engineering/infrastructure/adapter-interfaces/catalog.adapter-interface.ts";
import { DEFAULTS as REVIEW_DEFAULTS } from "./shared/domain/schemas/review.schema.ts";
import { join } from "node:path";
import { RubricEntity } from "./audit/domain/entities/rubric.entity.ts";
import { AuditAdapter } from "./audit/infrastructure/adapters/audit.adapter.ts";
import { DecisionModelAdapter } from "./shared/infrastructure/adapters/decision-model.adapter.ts";
import type { Validator } from "factory/sdk";
import { ProcessEntity } from "./engineering/domain/entities/process.entity.ts";
import type { Product } from "./engineering/infrastructure/adapter-interfaces/plant.adapter-interface.ts";
import type { CatalogSchema } from "./engineering/infrastructure/adapter-interfaces/catalog.adapter-interface.ts";
import { CatalogAdapter } from "./engineering/infrastructure/adapters/catalog.adapter.ts";
import { PlantAdapter } from "./engineering/infrastructure/adapters/plant.adapter.ts";
import { PlantRepositoryImplementation } from "./engineering/infrastructure/repository-implementations/plant.repository-implementation.ts";
import { resolveConfig } from "./shared/domain/schemas/configuration.schema.ts";
import { ArchiveWorkOrderUseCase } from "./floor/application/use-cases/archive-work-order.use-case.ts";
import { ListBuildingWorkOrdersUseCase } from "./floor/application/use-cases/list-building-work-orders.use-case.ts";
import { WorkOrderRepositoryImplementation } from "./floor/infrastructure/repository-implementations/work-order.repository-implementation.ts";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import * as path from "node:path";
import { ProjectDrawingsUseCase } from "./inspection/application/use-cases/project-drawings.use-case.ts";
import { ArchitectureSamplesAdapter } from "./inspection/infrastructure/adapters/architecture-samples.adapter.ts";
import { DrawingProjectionAdapter } from "./inspection/infrastructure/adapters/drawing-projection.adapter.ts";
import { GaugeRunAdapter } from "./inspection/infrastructure/adapters/gauge-run.adapter.ts";
import { GherkinAdapter } from "./inspection/infrastructure/adapters/gherkin.adapter.ts";
import { LintAdapter } from "./inspection/infrastructure/adapters/lint.adapter.ts";
import { QualityCertificateFileAdapter } from "./inspection/infrastructure/adapters/quality-certificate-file.adapter.ts";
import { RubricEvidenceAdapter } from "./inspection/infrastructure/adapters/rubric-evidence.adapter.ts";
import type { InspectionCertificateRecordResponse } from "./inspection/infrastructure/adapter-interfaces/final-inspection.adapter-interface.ts";
import { DrawingProjectionRepositoryImplementation } from "./inspection/infrastructure/repository-implementations/drawing-projection.repository-implementation.ts";
import * as paths from "./shared/infrastructure/adapters/process.adapter.ts";
import { MaintainEquipmentUseCase } from "./maintenance/application/use-cases/maintain-equipment.use-case.ts";
import { EquipmentInstallationService, SECTION } from "./maintenance/domain/services/equipment-installation.service.ts";
import { SuspectProcedureService } from "./maintenance/domain/services/suspect-procedure.service.ts";
import { EquipmentAdapter, PLACES } from "./maintenance/infrastructure/adapters/equipment.adapter.ts";
import { EquipmentRepositoryImplementation } from "./maintenance/infrastructure/repository-implementations/equipment.repository-implementation.ts";
import { AssessWorkOrderUseCase } from "./planning/application/use-cases/assess-work-order.use-case.ts";
import { RecordFeedbackUseCase } from "./planning/application/use-cases/record-feedback.use-case.ts";
import { ValidateSaga } from "./planning/framework/sagas/validate.saga.ts";
import { DecisionJudgeAdapter } from "./planning/infrastructure/adapters/decision-judge.adapter.ts";
import { FeedbackRepositoryImplementation } from "./planning/infrastructure/repository-implementations/feedback.repository-implementation.ts";
import { WorkOrderAssessmentRepositoryImplementation } from "./planning/infrastructure/repository-implementations/work-order-assessment.repository-implementation.ts";
import { NotValidatable } from "./planning/domain/exceptions/planning.exceptions.ts";
import { PublishArtifactsUseCase } from "./planning/application/use-cases/publish-artifacts.use-case.ts";
import { LinkedPlanAdapter } from "./planning/infrastructure/adapters/linked-plan.adapter.ts";
import { GithubIssuesAdapter } from "./planning/infrastructure/adapters/github-issues.adapter.ts";
import { PlanIssuesRepositoryImplementation } from "./planning/infrastructure/repository-implementations/plan-issues.repository-implementation.ts";
import { EnvironmentAdapter } from "./shared/infrastructure/adapters/environment.adapter.ts";
import { OpenSpecAdapter } from "./shared/infrastructure/adapters/openspec.adapter.ts";
import { CHANGES, DECISIONS, PROCEDURES } from "./shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import { PACKAGE_ROOT, PROJECT_ROOT, SOURCE_EXT, ProcessAdapter } from "./shared/infrastructure/adapters/process.adapter.ts";
import { indexStanding } from "./shared/domain/schemas/standing-record.schema.ts";
import { BaseController } from "./shared/framework/router/index.ts";

const runtime = new ProcessAdapter();

export { projectOf } from "./shared/framework/hook-input.ts";

export type Schema = CatalogSchema<Validator>;

export const graph = {
  loadWorkstreams: ProcessEntity.loadWorkstreams,
  upstream: (workstreams: Workstream[], id: string) => ProcessEntity.ofWorkstreams(workstreams).upstreamOf(id),
  runOrder: (workstreams: Workstream[]) => ProcessEntity.ofWorkstreams(workstreams).runOrder(),
  mayRunTogether: (workstreams: Workstream[], left: string, right: string) =>
    ProcessEntity.ofWorkstreams(workstreams).mayRunTogether(left, right),
  ownerOf: (workstreams: Workstream[], layer: string) => ProcessEntity.ofWorkstreams(workstreams).ownerOf(layer),
  withUpstream: (workstreams: Workstream[], id: string) => ProcessEntity.ofWorkstreams(workstreams).withUpstream(id),
};

const catalog = new CatalogAdapter<Validator>(
  PACKAGE_ROOT, PROJECT_ROOT, SOURCE_EXT, runtime.environment, resolveConfig, runtime.loadModule, graph.loadWorkstreams,
  validatorModuleResponseSchema<Validator["ready"], NonNullable<Validator["judgements"]>>(),
);

export const { schema, products, project, loadValidationProcess } = catalog;
export const schemaYaml = { schemaFiles: catalog.schemaFiles, emitSchema: catalog.emitSchema };

export const sdkLoadSchema = schema.loadSchema;

const plant = (root: string, readProducts: (root: string) => Promise<Product[]>) =>
  new PlantRepositoryImplementation(new PlantAdapter(root, readProducts));

export async function listProducts(root: string) {
  if (!await products.declaresProducts(root)) return [];

  return (await plant(root, products.projectProducts).getPlant()).lines.map((line) => ({
    name: line.name,
    root: line.folder,
    schema: line.process,
  }));
}

const documents = new OpenSpecAdapter(PROJECT_ROOT);
const environment = new EnvironmentAdapter();

const equipment = EquipmentAdapter.forProject(products,
  (root) => indexStanding(documents.readDocuments(root, PROCEDURES), "Procedure"));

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
  withSection: installation.withSection.bind(installation),
  run: (args: string[]) => maintainEquipment(PROJECT_ROOT, { fix: args.includes("--fix") }),
};

export const suspects = {
  codeOf: procedures.codeOf.bind(procedures),
  runsOf: procedures.runsOf.bind(procedures),
  holdingsOf: equipment.holdingsOf.bind(equipment),
  suspectsOf: procedures.suspectsOf.bind(procedures),
};

const assessment = new AssessWorkOrderUseCase(
  new WorkOrderAssessmentRepositoryImplementation(
    documents, DecisionJudgeAdapter.forProject(products, REVIEW_DEFAULTS), LinkedPlanAdapter.forProject(products),
  ),
);

const validation = new ValidateSaga({
  async processOf(root, name) {
    const process = assessment.processName(root, name, schema.schemaNames());

    return loadValidationProcess(root, process);
  },
  validate: assessment.execute.bind(assessment),
});

export const assess = validation.execute.bind(validation);

const feedback = new RecordFeedbackUseCase(new FeedbackRepositoryImplementation(documents));
export const recordFeedback = feedback.execute.bind(feedback);

export async function knownOrder(root: string, name: string) {
  try {
    return await assess(root, name);
  } catch (failure) {
    if (failure instanceof NotValidatable) return null;

    throw failure;
  }
}

export async function findings(name: string) {
  try {
    return (await assess(PROJECT_ROOT, name)).findings;
  } catch (failure) {
    if (failure instanceof NotValidatable) return [{ rule: "not-validatable", message: failure.message }];

    throw failure;
  }
}

const workOrders = new WorkOrderRepositoryImplementation(documents);
const building = new ListBuildingWorkOrdersUseCase(workOrders);
const listBuilding = building.execute.bind(building);

export function buildingWorkOrders(root: string) {
  return listBuilding(
    root, (name) => knownOrder(root, name),
    async (name) => (await schema.loadSchema(name)).definition.workstreams.length > 0,
  );
}

const archive = new ArchiveWorkOrderUseCase(workOrders);
export const archiveOrder = archive.execute.bind(archive);

/** Archives a change in GitHub under the name `origin` and gives its issues and the address of its plan; null in a folder project. With `moving`, it is already in the archive of the folder. */
export async function publishArchived(root: string, name: string, origin: string, moving = false): Promise<{ issues: number[]; url: string } | null> {
  const artifacts = (await products.readProjectConfig(root))?.artifacts;
  if (artifacts?.place !== "github") return null;

  const github = new GithubIssuesAdapter(root, artifacts.repository);
  const plans = new PlanIssuesRepositoryImplementation(new OpenSpecAdapter(root), github);
  const publication = new PublishArtifactsUseCase(plans);
  const publish = publication.execute.bind(publication);
  const { plan, issues } = await publish(name, { origin, moving });

  return { issues, url: await github.issueUrl(plan) };
}

export const inImplementation = async (root: string, name: string) => (await buildingWorkOrders(root)).some((order) => order.name === name);

const archunit = (): typeof import("archunit") => createRequire(import.meta.url)("archunit");

export const gaugeLayout = GherkinAdapter.layout({
  ARCHITECTURE_SPECS: paths.ARCHITECTURE_SPECS,
  FACTORY_REPOSITORY: paths.FACTORY_REPOSITORY,
  SOURCE_EXT: paths.SOURCE_EXT,
  productOf: products.productOf,
  holderNames: schema.holderNames,
  loadHolder: schema.loadHolder,
});

export const rules = LintAdapter.rules({
  projectFiles: (...args) => archunit().projectFiles(...args),
  withUpstream: graph.withUpstream,
  product: { get root() { return project.product.root; } },
  workingDirectory: runtime.workingDirectory,
  digest: (text) => createHash("sha256").update(text).digest("hex").slice(0, 16),
});

const samples = new ArchitectureSamplesAdapter({
  clearGraphCache: () => archunit().clearGraphCache(),
  withUpstream: graph.withUpstream,
  archunitRules: rules.archunitRules,
  idsInMessages: rules.idsInMessages,

});

const { examples: sampleExamples, expectations, fileOf, parseExampleFile, parseExampleText, recordFindings, ...format } = samples;
export const exampleFile = { parseExampleFile, parseExampleText, recordFindings };
export const examples = { examples: sampleExamples, fileOf };
export const expectFile = { NO_FINDINGS: format.NO_FINDINGS, findingLines: format.findingLines, parseFindingLines: format.parseFindingLines };

export const test = new GaugeRunAdapter({
  PROJECT_ROOT: paths.PROJECT_ROOT,
  get config() { return project.config; },
  get product() { return project.product; },

});

export const certificateFiles = (root: string) => new QualityCertificateFileAdapter(root, CHANGES, async (name) => {
  const named = documents.readChange(root, name)?.product;
  const legacy = named && (await products.legacyProducts(root)).find(({ name }) => name === named);
  if (legacy) return [legacy.root];

  const product = await products.productOf(root, named);

  return product.name ? [product.root] : products.productRoots(product.config);
});

export function digestOf(root: string, name: string): Promise<string> {
  return certificateFiles(root).digestOf(name);
}

export function readEvidence(root: string, name: string) {
  return certificateFiles(root).readEvidence(name);
}

export function writeEvidence(root: string, record: InspectionCertificateRecordResponse): void {
  certificateFiles(root).writeEvidence(record);
}

const drawingProjection = new ProjectDrawingsUseCase(
  new DrawingProjectionRepositoryImplementation(documents, new DrawingProjectionAdapter(documents)),
);

export const projectDrawings = drawingProjection.execute.bind(drawingProjection, inImplementation);

export const judgementCases = RubricEvidenceAdapter.cases;
export const sdkArchitecture = project.architecture;
export const sdkExampleArchitecture = project.exampleArchitecture;
export const sdkExamples = sampleExamples;
export const sdkExpectations = expectations;
export const sdkRuleIds = rules.ruleIds;

/** The rubric evidence of one layer's examples, as `factory expect` and the layers' rubric tests measure it. */
export function judgements(layer: string, dir: string) {
  const config = project.config.review;
  const key = environment.loadEnv(PROJECT_ROOT, runtime.environment())[config.keyVariable];
  const client = key ? new DecisionModelAdapter({ key, model: config.model }) : undefined;
  const adapter = new AuditAdapter(async () => new Map(), () => null);

  const rows = RubricEntity.fromDocuments(
    adapter.listRubrics(PROJECT_ROOT, project.RUBRICS), adapter.listPackageNames(PROJECT_ROOT),
    (content) => adapter.hashContent(content),
  ).rows;

  return judgementCases({
    layer, dir, model: config.model,
    cases: exampleFile.parseExampleFile(join(dir, layer + ".examples.md")).rubric,
    questions: new Map(rows.filter((row) => row.verdict === "accepted").map((row) => [row.id, row.questionForModel()])),
    ask: client && (async (state, question) => {
      const answers = await client.ask(state, [{ name: "violation", instructions: question, excerpt: state }]);

      return answers.get("violation") ?? NaN;
    }),
  });
}

BaseController.register({
  graph, schema, products, project, schemaYaml, sdkLoadSchema, listProducts, loadValidationProcess,
  buildingWorkOrders, archiveOrder, publishArchived, knownOrder, findings,
  projectDrawings, readEvidence, digestOf, writeEvidence, certificateFiles, gaugeLayout, inImplementation,
  exampleFile, examples, expectFile, rules, test, judgementCases,
  sdkArchitecture, sdkExampleArchitecture, sdkExamples, sdkExpectations, sdkRuleIds,
  doctor, installed, suspects, assess, recordFeedback, judgements,
});

export const sdkValidateChange = assess;

export const consolidated = {
  readConsolidated: (root: string) => ({
    decisions: indexStanding(documents.readDocuments(root, DECISIONS), "Decision"),
    procedures: indexStanding(documents.readDocuments(root, PROCEDURES), "Procedure"),
  }),
};

export const merged = {
  async specsAsChangesInImplementationLeaveThem(root: string) {
    const projection = await projectDrawings(root);

    return projection ? { base: projection.root, dispose: projection.dispose } : { base: root, dispose: () => {} };
  },
};
