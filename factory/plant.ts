import type { Workstream } from "./shared/domain/schemas/line-types.schema.ts";
import { validatorModuleResponseSchema } from "./engineering/infrastructure/adapter-interfaces/catalog.adapter-interface.ts";
import { join } from "node:path";
import { DecisionModelAdapter } from "./shared/infrastructure/adapters/decision-model.adapter.ts";
import type { Validator } from "factory/sdk";
import { ModulePackageValueObject } from "./engineering/domain/value-objects/module-package.value-object.ts";
import { ProcessEntity } from "./engineering/domain/entities/process.entity.ts";
import type { Product } from "./engineering/infrastructure/adapter-interfaces/plant.adapter-interface.ts";
import type { CatalogSchema } from "./engineering/infrastructure/adapter-interfaces/catalog.adapter-interface.ts";
import { CatalogAdapter } from "./engineering/infrastructure/adapters/catalog.adapter.ts";
import { PlantAdapter } from "./engineering/infrastructure/adapters/plant.adapter.ts";
import { PlantRepositoryImplementation } from "./engineering/infrastructure/repository-implementations/plant.repository-implementation.ts";
import { declaredCheckpointsOf, resolveConfig, type DeclaredCheckpointParams } from "./shared/domain/schemas/configuration.schema.ts";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import * as path from "node:path";
import { ProjectDrawingsUseCase } from "./inspection/application/use-cases/project-drawings.use-case.ts";
import { ArchitectureSamplesAdapter } from "./inspection/infrastructure/adapters/architecture-samples.adapter.ts";
import { DrawingProjectionAdapter } from "./inspection/infrastructure/adapters/drawing-projection.adapter.ts";
import { GaugeRunAdapter } from "./inspection/infrastructure/adapters/gauge-run.adapter.ts";
import { GherkinAdapter } from "./inspection/infrastructure/adapters/gherkin.adapter.ts";
import { LintAdapter } from "./inspection/infrastructure/adapters/lint.adapter.ts";
import { RubricEvidenceAdapter } from "./inspection/infrastructure/adapters/rubric-evidence.adapter.ts";
import { DrawingProjectionRepositoryImplementation } from "./inspection/infrastructure/repository-implementations/drawing-projection.repository-implementation.ts";
import * as paths from "./shared/infrastructure/adapters/process.adapter.ts";
import { EnvironmentAdapter } from "./shared/infrastructure/adapters/environment.adapter.ts";
import { OpenSpecAdapter } from "./shared/infrastructure/adapters/openspec.adapter.ts";
import { DECISIONS, PROCEDURES } from "./shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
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

export const { schema, products, project, topologyOf } = catalog;

/** What a change is validated against, with what is wrong in the checkpoints its project declares. */
export async function loadValidationProcess(root: string, ...named: [name: string, products?: string[]]) {
  return { ...await catalog.loadValidationProcess(root, ...named), checkpointFaults: await faultsDeclaredIn(await products.readProjectConfig(root) ?? {}) };
}

/** A declaration that cannot be read has a fault too, so that validation names it instead of failing. */
async function faultsDeclaredIn(config: Parameters<typeof declaredCheckpointsOf>[0]): ReturnType<typeof checkpointFaults> {
  let declared: DeclaredCheckpointParams[];

  try {
    declared = declaredCheckpointsOf(config);
  } catch (cause) {
    return [{ checkpoint: "verification.checkpoints", fault: `it cannot be read, ${cause instanceof Error ? cause.message : cause}`, repair: "give each checkpoint a name and each field its type" }];
  }

  return declared.length ? checkpointFaults(declared) : [];
}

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

/** What a project builds: the workstreams of each product, and the model it names for each builder. */
export async function builtProject(root: string) {
  const built = await Promise.all((await products.projectProducts(root)).map(async (product) => ({
    name: product.name, root: product.root, workstreams: Object.keys((await schema.loadSchema(product.schema)).workstreams),
  })));

  return { declared: await products.declaresProducts(root), products: built, models: (await products.readProjectConfig(root))?.implement?.models };
}

/** Whether a text is the kept check of a module as an earlier release generated it. */
export const isKeptCheck = (text: string): boolean => ModulePackageValueObject.isKeptCheck(text);

export const documents = new OpenSpecAdapter(PROJECT_ROOT);
const environment = new EnvironmentAdapter();

/** The parts of the other contexts, each loaded by the first order that uses it. */
const planning = () => import("./plant-planning.ts");
const floor = () => import("./plant-floor.ts");

type Planning = Awaited<ReturnType<typeof planning>>;
type Floor = Awaited<ReturnType<typeof floor>>;

export const assess = async (...given: Parameters<Planning["assess"]>) => (await planning()).assess(...given);
export const recordFeedback = async (...given: Parameters<Planning["recordFeedback"]>) => (await planning()).recordFeedback(...given);
export const knownOrder = async (...given: Parameters<Planning["knownOrder"]>) => (await planning()).knownOrder(...given);
export const findings = async (...given: Parameters<Planning["findings"]>) => (await planning()).findings(...given);
export const publishArchived = async (...given: Parameters<Planning["publishArchived"]>) => (await planning()).publishArchived(...given);
export const archiveOrder = async (...given: Parameters<Floor["archiveOrder"]>) => (await floor()).archiveOrder(...given);

export const stageStarts = async (...given: Parameters<Floor["stageStarts"]>) => (await floor()).stageStarts(...given);
export const routeOf = async (...given: Parameters<Floor["routeOf"]>) => (await floor()).routeOf(...given);

export const markClosed = async (...given: Parameters<Floor["markClosed"]>) => (await floor()).markClosed(...given);

/** Why the commit guard would refuse to commit what the checkout has uncommitted. */
export async function refusedCommit(root: string): Promise<string[]> {
  const { ChangeControlController } = await import("./change-control/framework/controllers/change-control.controller.ts");
  const { data } = await ChangeControlController.authorizeCommit({ command: "commit authorize", args: ["git add --all && git commit --file=-"], workingDirectory: root, input: {} });

  return data?.refusals ?? [];
}

/** Nothing is being built where no change is open, so the floor is not even loaded. */
export async function buildingWorkOrders(root: string): ReturnType<Floor["buildingWorkOrders"]> {
  return documents.activeChanges(root).length ? (await floor()).buildingWorkOrders(root) : [];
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
  extractGraph: (...args) => archunit().extractGraph(...args),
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

/** Removes what a checkout keeps of the checkpoints of a change. */
export async function dropRecords(root: string, name: string): Promise<void> {
  const { CheckpointFileAdapter } = await import("./inspection/infrastructure/adapters/checkpoint-file.adapter.ts");
  new CheckpointFileAdapter(root).remove(name);
}

/** What the branch changed against its base, but the feedback a verification raises. */
export async function changedPaths(root: string): Promise<string[]> {
  const { CheckpointFileAdapter } = await import("./inspection/infrastructure/adapters/checkpoint-file.adapter.ts");

  return new CheckpointFileAdapter(root).changedPaths();
}

/** What is wrong with the checkpoints a project declares, beside the ones the schemas of the package ship. */
export async function checkpointFaults(declared: DeclaredCheckpointParams[]) {
  const { CheckpointRouteValueObject } = await import("./inspection/domain/value-objects/checkpoint-route.value-object.ts");
  const definitions = await Promise.all(schema.schemaNames().map((name) => schema.loadSchema(name)));
  const shipped = new Map(definitions.flatMap(({ definition }) => definition.checkpoints ?? []).map((checkpoint) => [checkpoint.name, checkpoint]));

  return CheckpointRouteValueObject.from({ shipped: [...shipped.values()], declared }).faults;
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
export async function judgements(layer: string, dir: string) {
  const config = project.config.review;
  const variables = environment.loadEnv(PROJECT_ROOT, runtime.environment());
  const key = variables[config.keyVariable];
  const endpoint = variables.FACTORY_DECISIONS_ENDPOINT || config.endpoint;
  const client = key ? new DecisionModelAdapter({ key, model: config.model, endpoint }) : undefined;

  const [{ RubricEntity }, { AuditAdapter }] = await Promise.all([
    import("./audit/domain/entities/rubric.entity.ts"), import("./audit/infrastructure/adapters/audit.adapter.ts"),
  ]);

  const adapter = new AuditAdapter(async () => new Map(), () => null);

  const rows = RubricEntity.fromDocuments(
    adapter.listRubrics(PROJECT_ROOT, project.RUBRICS), adapter.listPackageNames(PROJECT_ROOT),
    (content) => adapter.hashContent(content),
  ).rows;

  return judgementCases({
    layer, dir, model: config.model, threshold: config.threshold,
    cases: exampleFile.parseExampleFile(join(dir, layer + ".examples.md")).rubric,
    questions: new Map(rows.filter((row) => row.verdict === "accepted").map((row) => [row.id, row.questionForModel()])),
    ask: client && (async (state, question) => {
      const answers = await client.ask(state, [{ name: "violation", instructions: question, excerpt: state }]);

      return answers.get("violation") ?? NaN;
    }),
  });
}

BaseController.register({
  graph, schema, products, project, schemaYaml, sdkLoadSchema, listProducts, loadValidationProcess, topologyOf,
  builtProject, buildingWorkOrders, stageStarts, routeOf, markClosed, refusedCommit, isKeptCheck, archiveOrder, publishArchived, knownOrder, findings,
  projectDrawings, dropRecords, changedPaths, checkpointFaults, gaugeLayout, inImplementation,
  exampleFile, examples, expectFile, rules, test, judgementCases,
  sdkArchitecture, sdkExampleArchitecture, sdkExamples, sdkExpectations, sdkRuleIds,
  assess, recordFeedback, judgements,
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
