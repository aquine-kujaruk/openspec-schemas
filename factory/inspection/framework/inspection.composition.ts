import { configureInspectionController } from "./controllers/inspection.controller.ts";
import { terminal } from "../../shared/infrastructure/adapters/terminal.adapter.ts";
import { LintAdapter } from "../infrastructure/adapters/lint.adapter.ts";
import * as compose from "../infrastructure/adapters/lint.adapter.ts";
import { ArchitectureSamplesAdapter } from "../infrastructure/adapters/architecture-samples.adapter.ts";
import { GherkinAdapter } from "../infrastructure/adapters/gherkin.adapter.ts";
import { GaugeRunAdapter } from "../infrastructure/adapters/gauge-run.adapter.ts";
import { fileSystem } from "../../shared/infrastructure/adapters/file-system.adapter.ts";
import * as path from "node:path";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { createHash } from "node:crypto";
import { runtime } from "../../shared/infrastructure/adapters/process.adapter.ts";


import { DrawingProjectionAdapter } from "../infrastructure/adapters/drawing-projection.adapter.ts";
import { QualityException } from "../domain/exceptions/quality.exceptions.ts";
import { RulesRecordSchema, type RulesLedgerParams } from "../domain/schemas/rules-ledger.schema.ts";
import type { InspectionCertificateRecordResponse } from "../infrastructure/adapter-interfaces/final-inspection.adapter-interface.ts";
import { FinalInspectionAdapter } from "../infrastructure/adapters/final-inspection.adapter.ts";
import { FinalInspectionRepositoryImplementation } from "../infrastructure/repository-implementations/final-inspection.repository-implementation.ts";
import { QualityCertificateFileAdapter } from "../infrastructure/adapters/quality-certificate-file.adapter.ts";
import { StageHoldAdapter } from "../infrastructure/adapters/stage-hold.adapter.ts";
import { StageHoldRepositoryImplementation } from "../infrastructure/repository-implementations/stage-hold.repository-implementation.ts";
import { capture, PROJECT_ROOT } from "../../shared/infrastructure/adapters/process.adapter.ts";

import type { ReviewParams } from "../../shared/domain/schemas/line-types.schema.ts";
import { RubricEvidenceAdapter } from "../infrastructure/adapters/rubric-evidence.adapter.ts";

import * as paths from "../../shared/infrastructure/adapters/process.adapter.ts";
import * as plan from "../../shared/domain/schemas/plan-document.schema.ts";
import { hookInput, projectOf } from "../../shared/framework/hook-input.ts";
import type { EnvironmentAdapter } from "../../shared/infrastructure/adapters/environment.adapter.ts";
import { CHANGES, GATE, type OpenSpecAdapterInterface, type RaisedResponse } from "../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import type { PlantBuildingWorkOrders, PlantDoctor, PlantEngineering } from "../../plant-types.ts";

/** archunit checks for vitest globals as it loads, so it is loaded only when a rule runs, not when the plant is composed. */
const archunit = (): typeof import("archunit") => createRequire(import.meta.url)("archunit");

export function composeInspection(
  workOrders: OpenSpecAdapterInterface,
  { graph, products, project, schema, schemaYaml }: PlantEngineering,
  doctor: PlantDoctor,
  environment: EnvironmentAdapter,
  building: PlantBuildingWorkOrders,
  inImplementation: (root: string, name: string) => Promise<boolean>,
  recordFeedback: (root: string, name: string, finding: RaisedResponse) => void,
) {
  const generated = GherkinAdapter.layout({
      globSync: fileSystem.globSync,
      basename: path.basename,
      dirname: path.dirname,
      join: path.join,
      relative: path.relative,
      ARCHITECTURE_SPECS: paths.ARCHITECTURE_SPECS,
      FACTORY_REPOSITORY: paths.FACTORY_REPOSITORY,
      SOURCE_EXT: paths.SOURCE_EXT,
      productOf: products.productOf,
      holderNames: schema.holderNames,
      loadHolder: schema.loadHolder,
    });

  const rules = LintAdapter.rules({
    existsSync: fileSystem.existsSync,
    writeFileSync: fileSystem.writeFileSync,
    join: path.join,
    projectFiles: (...args) => archunit().projectFiles(...args),
    withUpstream: graph.withUpstream,
    cacheDir: paths.cacheDir,
    product: project.product,
    workingDirectory: runtime.workingDirectory,
    readFileSync: fileSystem.readFileSync,
    digest: (text) => createHash("sha256").update(text).digest("hex").slice(0, 16),
  });

  const samples = new ArchitectureSamplesAdapter({
      globSync: fileSystem.globSync,
      mkdirSync: fileSystem.mkdirSync,
      mkdtempSync: fileSystem.mkdtempSync,
      writeFileSync: fileSystem.writeFileSync,
      tmpdir,
      basename: path.basename,
      dirname: path.dirname,
      join: path.join,
      clearGraphCache: () => archunit().clearGraphCache(),
      withUpstream: graph.withUpstream,
      archunitRules: rules.archunitRules,
      idsInMessages: rules.idsInMessages,
      readFileSync: fileSystem.readFileSync,
      jsonOf: paths.jsonOf,
      runTool: paths.runTool,
      workingDirectory: runtime.workingDirectory,
      changeDirectory: runtime.changeDirectory,
    });

  const { examples, expectations, fileOf, parseExampleFile, parseExampleText, recordFindings, ...format } = samples;
  const exampleFile = { parseExampleFile, parseExampleText, recordFindings };
  const exampleTools = { examples, fileOf };
  const expectFile = { NO_FINDINGS: format.NO_FINDINGS, findingLines: format.findingLines, parseFindingLines: format.parseFindingLines };

  const test = new GaugeRunAdapter({
    spawnSync: runtime.spawnSync,
    existsSync: fileSystem.existsSync,
    readFileSync: fileSystem.readFileSync,
    rmSync: fileSystem.rmSync,
    writeFileSync: fileSystem.writeFileSync,
    basename: path.basename,
    join: path.join,
    cacheDir: paths.cacheDir,
    PROJECT_ROOT: paths.PROJECT_ROOT,
    config: project.config,
    product: project.product,
    environment: runtime.environment,
    nodeExecutable: runtime.nodeExecutable,
  });

  const generate =
    new GherkinAdapter({
      existsSync: fileSystem.existsSync,
      lstatSync: fileSystem.lstatSync,
      globSync: fileSystem.globSync,
      mkdirSync: fileSystem.mkdirSync,
      readFileSync: fileSystem.readFileSync,
      rmSync: fileSystem.rmSync,
      basename: path.basename,
      dirname: path.dirname,
      join: path.join,
      relative: path.relative,
      layoutOf: generated.layoutOf,
      rubricExamples: (dir, layer) => {
        const source = path.join(dir, layer + ".examples.md");
        if (!fileSystem.existsSync(source)) return "";

        const rows = [...exampleFile.parseExampleFile(source).rubric].flatMap(([row, cases]) =>
          [...cases].map(([name, sample]) => `        | ${row} | ${name} | ${sample.expectedVerdict} |`));

        if (!rows.length) return "";

        return [
          "", "  Rule: Recorded rubric judgements", "",
          "    Scenario Outline: rubric <row> / <example> is <verdict>",
          "      Given the example `<example>` <!-- exampleFolder -->",
          "      When rubric row `<row>` is judged <!-- rubricJudged -->",
          "      Then its verdict is `<verdict>` <!-- rubricVerdict -->", "",
          "      Examples:", "        | row | example | verdict |", ...rows, "",
        ].join("\n");
      },
      productTestOf: generated.productTestOf,
      mergedSpecs: (root) => controller.projectDrawings(root, (name) => inImplementation(root, name)),
      DEVELOPING: paths.DEVELOPING,
      PROJECT_ROOT: paths.PROJECT_ROOT,
      runTool: paths.runTool,
      config: project.config,
      loadSchema: schema.loadSchema,
      schemaNames: schema.schemaNames,
      emitSchema: schemaYaml.emitSchema,
      schemaFiles: schemaYaml.schemaFiles,
    });

  const check = new LintAdapter({
    globSync: fileSystem.globSync,
    writeFileSync: fileSystem.writeFileSync,
    join: path.join,
    resolve: path.resolve,
    sep: path.sep,
    COVERAGE_RULE: compose.COVERAGE_RULE,
    fallowConfig: compose.fallowConfig,
    oxlintConfig: compose.oxlintConfig,
    fileOf: fileOf,
    generate: generate.generate,
    withUpstream: graph.withUpstream,
    cacheDir: paths.cacheDir,
    jsonOf: paths.jsonOf,
    PROJECT_ROOT: paths.PROJECT_ROOT,
    runTool: paths.runTool,
    architecture: project.architecture,
    config: project.config,
    product: project.product,
    archunitRules: rules.archunitRules,
  });

  const rulesRecord = () => path.join(paths.PROJECT_ROOT, project.product.root, ".factory-rules.json");
  const installedLedger = () => rules.ledger(project.architecture, project.EXAMPLE_FILES, project.RUBRICS);

  const recordedLedger = (): RulesLedgerParams | undefined =>
    fileSystem.existsSync(rulesRecord())
      ? RulesRecordSchema.parse(JSON.parse(fileSystem.readFileSync(rulesRecord(), "utf8"))).rules
      : undefined;

  const EVIDENCE = "evidence.md";

  const certificateFiles = (root: string) => new QualityCertificateFileAdapter(root, CHANGES, async (name) => {
    const product = await products.productOf(root, workOrders.readChange(root, name)?.product);

    return product.name ? [product.root] : products.productRoots(product.config);
  });

  function digestOf(root: string, name: string): Promise<string> {
    return certificateFiles(root).digestOf(name);
  }

  function readEvidence(root: string, name: string) {
    return certificateFiles(root).readEvidence(name);
  }

  function writeEvidence(root: string, record: InspectionCertificateRecordResponse): void {
    certificateFiles(root).writeEvidence(record);
  }

  const loadInspectionProcess = async (root: string, name: string) => {
    const order = workOrders.readChange(root, name);
    if (!order) throw new QualityException(`no active change is called ${name}`);

    if (!order.schema || !schema.schemaNames().includes(order.schema))
      throw new QualityException(
        `the change ${name} was made with the schema ${order.schema ?? "(none)"}, which this package does not define; schemas: ${schema.schemaNames().join(", ")}`,
      );

    const product = await products.productOf(root, order.product);
    const layout = await generated.layoutOf(root, order.product);
    const process = await schema.loadSchema(order.schema);
    const lineProcess = await schema.loadSchema(product.schema);
    const keyVariable = product.config.review.keyVariable;
    const key = environment.loadEnv(root, runtime.environment())[keyVariable];

    return { order, product, layout, process, lineProcess, key, keyVariable };
  };

  const inspectionOf = (root: string, name: string, loaded: Awaited<ReturnType<typeof loadInspectionProcess>>) => {
    const { order, product, layout, process, lineProcess, key, keyVariable } = loaded;

    const zones = Object.entries(process.workstreams).flatMap(([id, workstream]) =>
      workstream.layers(product.config).flatMap((layer) =>
        (layer.fallow?.zones ?? []).map(({ patterns }) => ({ id, patterns })),
      ),
    );

    const adapter = new FinalInspectionAdapter(root, {
      line: product.name,
      auditEnvironment: { ...runtime.environment(), [keyVariable]: key },
      findWorkstream: (file) => {
        const relative = product.name && file.startsWith(`${product.root}/`)
          ? file.slice(product.root.length + 1)
          : file;

        return zones.find(({ patterns }) => patterns.some((pattern) => path.matchesGlob(relative, pattern)))?.id;
      },
      snapshot: {
        name,
        repository: layout.repository,
        drawings: order.deltaSpecs.map((file) => {
          const spec = file.replace(/^specs\//, "").replace(/\/spec\.md$/, "");
          const source = path.join(order.dir, file);
          const text = fileSystem.readFileSync(source, "utf8");
          const gauge = generated.testOf(spec, layout);
          const suite = path.join("test", "schemas", spec + ".test.ts");

          if (!gauge && layout.repository && fileSystem.existsSync(path.join(root, suite)))
            return { spec, text, gauge: suite, expected: GherkinAdapter.scenariosOfDelta(source) };

          return { spec, text, gauge };
        }),
        workstreams: !plan.parsePlan(order.plan ?? "").phases.some((phase) => phase.tasks.length) ? [] : Object.entries(process.workstreams).map(([id, workstream]) => ({
          id,
          upstream: product.config.workstreams[id]?.dependsOn ?? [],
          tests: workstream.tests ?? [],
        })),
        procedures: plan.parsePlan(order.plan ?? "").procedures.map((block) => ({
          slug: block.slug,
          environments: (plan.tagOf(block, "env")?.value ?? "").split(",").filter(Boolean),
          declined: plan.tagOf(block, "probed")?.value === "declined",
        })),
        platform: product.config.platform.name,
        review: { hasRubric: lineProcess.rubrics.length > 0, keyVariable, configured: Boolean(key) },
        tickedTasks: plan.parsePlan(order.plan ?? "").phases.flatMap(({ tasks }) => tasks.filter(({ done }) => done).map(({ text, workstream }) => ({ text, workstream }))),
      },
    }, certificateFiles(root));

    return new FinalInspectionRepositoryImplementation(adapter);
  };

  const loadStages = async (root: string) => {
    const workOrdersInProgress = await building(root);

    return Promise.all(workOrdersInProgress.map(async ({ name, schema: processName, product, plan }) => {
      const [line, process] = await Promise.all([products.productOf(root, product), schema.loadSchema(processName)]);

      return {
        stage: { name, process: processName, line: product, phases: plan.phases, pendingFeedback: workOrders.raised(root, name).length > 0 },
        workstreams: Object.entries(process.workstreams).map(([id, workstream]) => ({
          id, upstream: line.config.workstreams[id]?.dependsOn ?? [], tests: workstream.tests ?? [],
        })),
      };
    }));
  };

  const stageRepository = (root: string) => new StageHoldRepositoryImplementation(
    new StageHoldAdapter(root, CHANGES, GATE, {
      async hasCurrentVerification(name) {
        const evidence = readEvidence(root, name);

        return evidence?.verdict === "verified" && evidence.digest === await digestOf(root, name);
      },
      installed: () => doctor.readInstalled(root)?.installed,
      linked: (process) => doctor.schemaLinkHolds(root, process),
      hooks: (agent) => doctor.unwiredGuards(root, agent),
      places: doctor.PLACES,
    }),
  );


  const controller = configureInspectionController({
    workOrders,
    drawingProjection: new DrawingProjectionAdapter(workOrders),
    initialize: () => project.initialize(),
    line: () => project.product.name,
    drawings: generate,
    gauges: test,
    lint: check,
    recordedLedger,
    installedLedger,
    recordRules: (ledger) => fileSystem.writeFileSync(rulesRecord(), `${JSON.stringify({ rules: ledger }, null, 2)}\n`),
    deterministicIds: () => rules.deterministicIds(project.architecture),
    brokenBy: (wanted) => terminal.toStandardError(async () => {
      const broken = new Map<string, string[]>();

      await check.check([], ({ standard, file }) => {
        if (wanted.has(standard)) broken.set(standard, [...new Set([...broken.get(standard) ?? [], file || "the whole product"])]);
      });

      return broken;
    }),
    activeChanges: () => workOrders.activeChanges(PROJECT_ROOT),
    loadProcess: async (name) => inspectionOf(PROJECT_ROOT, name, await loadInspectionProcess(PROJECT_ROOT, name)),
    async raiseFeedback(name, finding) { recordFeedback(PROJECT_ROOT, name, finding); },
    evidenceFile: EVIDENCE,
    hold: () => {
      const cwd = hookInput().cwd ?? runtime.workingDirectory();

      const root = projectOf(runtime.environment().CLAUDE_PROJECT_DIR || cwd);

      return {
        repository: stageRepository(root),
        loadStages: () => loadStages(root),
        async raise(change, findings) { recordFeedback(root, change, { source: "the completion gate", names: change, findings }); },
      };
    },
  }, terminal);

  return {
    projectDrawings: controller.projectDrawings.bind(controller),
    readEvidence, digestOf, writeEvidence, exampleFile, examples: exampleTools, expectFile, rules, test,
    judgementCases: RubricEvidenceAdapter.cases,
    sdkArchitecture: project.architecture, sdkExampleArchitecture: project.exampleArchitecture,
    sdkExamples: examples, sdkExpectations: expectations, sdkRuleIds: rules.ruleIds,
  };
}
