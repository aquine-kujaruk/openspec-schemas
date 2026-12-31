import { ChangeFilesValueObject } from "../../../shared/domain/value-objects/change-files.value-object.ts";
import { parsePlan, tagOf } from "../../../shared/domain/schemas/plan-document.schema.ts";
import { WorkCenterValueObject } from "../../../shared/domain/value-objects/work-center.value-object.ts";
import { BaseController, type CliRequest } from "../../../shared/framework/router/index.ts";
import { CheckModuleUseCase } from "../../application/use-cases/check-module.use-case.ts";
import { AwaitStageUseCase } from "../../application/use-cases/await-stage.use-case.ts";
import { CertifyLineUseCase } from "../../application/use-cases/certify-line.use-case.ts";
import { CertifyStageUseCase } from "../../application/use-cases/certify-stage.use-case.ts";
import { ProveLineUseCase } from "../../application/use-cases/prove-line.use-case.ts";
import { ReviewCertificatesUseCase } from "../../application/use-cases/review-certificates.use-case.ts";
import { ReviewLineUseCase } from "../../application/use-cases/review-line.use-case.ts";
import { HoldBuilderUseCase } from "../../application/use-cases/hold-builder.use-case.ts";
import { HoldStageUseCase } from "../../application/use-cases/hold-stage.use-case.ts";
import { HoldTurnUseCase } from "../../application/use-cases/hold-turn.use-case.ts";
import { type InspectionOptions, type InspectionOutcome, InspectWorkOrderUseCase } from "../../application/use-cases/inspect-work-order.use-case.ts";
import { MakeGaugesUseCase } from "../../application/use-cases/make-gauges.use-case.ts";
import { RunGaugesUseCase } from "../../application/use-cases/run-gauges.use-case.ts";
import { RunQualityControlUseCase } from "../../application/use-cases/run-quality-control.use-case.ts";
import type { RulesLedgerParams } from "../../domain/schemas/rules-ledger.schema.ts";
import { ReviewRulesUseCase } from "../../application/use-cases/review-rules.use-case.ts";
import type { ControllerResult } from "../../../shared/framework/router/controller-result.ts";
import type { PlantBuildingWorkOrders, PlantDoctor, PlantEngineering, PlantInspection, PlantMarkClosed, PlantProject, PlantRecordFeedback, PlantRefusedCommit, PlantRouteOf } from "../../../plant-types.ts";
import * as path from "node:path";
import { HarnessAdapter } from "../../../shared/infrastructure/adapters/harness.adapter.ts";
import * as paths from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { replaceFile, RunFilesAdapter } from "../../../shared/infrastructure/adapters/run-files.adapter.ts";
import { EnvironmentAdapter } from "../../../shared/infrastructure/adapters/environment.adapter.ts";
import { OpenSpecAdapter } from "../../../shared/infrastructure/adapters/openspec.adapter.ts";
import { GherkinAdapter } from "../../infrastructure/adapters/gherkin.adapter.ts";
import { LintAdapter } from "../../infrastructure/adapters/lint.adapter.ts";
import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import { RulesRecordSchema } from "../../domain/schemas/rules-ledger.schema.ts";
import type { LineCertificationParams, StageCertificationParams, ZoneReadingParams } from "../../domain/schemas/certificate.schema.ts";
import type { BuildingStageParams } from "../../domain/schemas/stage-hold.schema.ts";
import { ClosingCommitValueObject } from "../../domain/value-objects/closing-commit.value-object.ts";
import { ClosingCommitAdapter } from "../../infrastructure/adapters/closing-commit.adapter.ts";
import { ProductPlaceAdapter } from "../../infrastructure/adapters/product-place.adapter.ts";
import { ZoneRunAdapter } from "../../infrastructure/adapters/zone-run.adapter.ts";
import { CertificateRepositoryImplementation } from "../../infrastructure/repository-implementations/certificate.repository-implementation.ts";
import { FinalInspectionAdapter } from "../../infrastructure/adapters/final-inspection.adapter.ts";
import { StageHoldAdapter } from "../../infrastructure/adapters/stage-hold.adapter.ts";
import { DrawingProjectionAdapter } from "../../infrastructure/adapters/drawing-projection.adapter.ts";
import { FinalInspectionRepositoryImplementation } from "../../infrastructure/repository-implementations/final-inspection.repository-implementation.ts";
import { StageHoldRepositoryImplementation } from "../../infrastructure/repository-implementations/stage-hold.repository-implementation.ts";

import { DrawingRepositoryImplementation } from "../../infrastructure/repository-implementations/drawing.repository-implementation.ts";
import { GaugeRunRepositoryImplementation } from "../../infrastructure/repository-implementations/gauge-run.repository-implementation.ts";
import { InspectionRepositoryImplementation } from "../../infrastructure/repository-implementations/inspection.repository-implementation.ts";
import type { GaugeRunAdapterInterface } from "../../infrastructure/adapter-interfaces/gauge-run.adapter-interface.ts";

import type { FinalInspectionRepositoryInterface } from "../../application/repository-interfaces/final-inspection.repository-interface.ts";
import type { StageHoldRepositoryInterface } from "../../application/repository-interfaces/stage-hold.repository-interface.ts";
import type { FindingParams } from "../../domain/schemas/inspect-work-order.schema.ts";
import { InspectSaga } from "../sagas/inspect.saga.ts";
import type { StageHoldValueObject } from "../../domain/value-objects/stage-hold.value-object.ts";
import { HoldStageSaga } from "../sagas/hold-stage.saga.ts";

import { ProjectDrawingsUseCase } from "../../application/use-cases/project-drawings.use-case.ts";
import { DrawingProjectionRepositoryImplementation } from "../../infrastructure/repository-implementations/drawing-projection.repository-implementation.ts";

import type { DrawingProjection } from "../../application/repository-interfaces/drawing-projection.repository-interface.ts";

const runtime = new paths.ProcessAdapter();

const fileSystem = new FileSystemAdapter();

const SCOPES = ["--workstream", "--layer", "--module", "--whole"];

export class InspectionController extends BaseController {
  static async projectDrawings(request: CliRequest): Promise<ControllerResult<DrawingProjection>> {
    const root = request.workingDirectory;
    const repository = new DrawingProjectionRepositoryImplementation(this.workOrders(root), this.drawingProjection(root));
    const ready = this.plant<PlantInspection["inImplementation"]>("inImplementation");

    return { data: await new ProjectDrawingsUseCase(repository).execute(ready, root) };
  }

  static async generate(request: CliRequest): Promise<ControllerResult> {
    await this.initialize();

    const makeGauges = new MakeGaugesUseCase(new DrawingRepositoryImplementation(this.drawings(request.workingDirectory)));
    const data = await makeGauges.execute(request.args);

    return data.exitStatus === 0 ? { data } : { data, failure: { kind: "broken", message: "" } };
  }

  static async test(request: CliRequest): Promise<ControllerResult> {
    await this.initialize();

    const runGauges = new RunGaugesUseCase(new GaugeRunRepositoryImplementation(this.gauges()));
    const status = await runGauges.execute(request.args);

    return status === 0 ? {} : { failure: { kind: status === 2 ? "invalid" : "broken", message: "" } };
  }

  static async check(request: CliRequest): Promise<ControllerResult> {
    await this.initialize();

    const root = request.workingDirectory;
    const inspection = new RunQualityControlUseCase(new InspectionRepositoryImplementation(this.lint(root)));
    const data = await inspection.execute(this.line(), request.args);
    if (data.passed() && !request.args.some((arg) => SCOPES.includes(arg))) this.recordRules(root, this.installedLedger());

    return data.passed() ? { data } : { data, failure: { kind: data.exitStatus === 2 ? "invalid" : "broken", message: "" } };
  }

  static checkModule(request: CliRequest): Promise<ControllerResult> {
    return this.answered("broken", QualityException, async () => {
      await this.initialize();

      const { args, workingDirectory: root } = request;
      const [requested = ""] = args;
      const project = this.plant<PlantProject>("project");

      const modules = fileSystem.globSync(project.config.modules, { cwd: root, withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .sort();

      const records = this.certificates(root);
      const checkModule = new CheckModuleUseCase(records, new ReviewCertificatesUseCase(records));
      const flag = args.indexOf("--workstream");
      const workstream = flag === -1 ? undefined : args[flag + 1] ?? "";
      const data = await checkModule.execute(requested, modules, { product: this.namedLine(), ...(workstream === undefined ? {} : { workstream }) });

      if (data.exitStatus === 2) {
        const message = modules.includes(requested)
          ? `Unknown workstream: ${workstream || "(none)"}. Workstreams: ${data.workstreams.join(", ")}`
          : `Unknown module: ${requested || "(none)"}. Modules: ${data.modules.join(", ")}`;

        return { data, failure: { kind: "invalid", message } };
      }

      return this.toldAs(data, data.exitStatus === 0, data.zones.flatMap((zone) => this.zoneLines(zone, zone.ran ? "run now" : "kept")));
    });
  }

  static certify(request: CliRequest): Promise<ControllerResult> {
    if (request.args.includes("--check")) return this.reviewCertificates(request);

    return this.stageAnswered(request, async (name, phase) => {
      const records = this.certificates(request.workingDirectory, name);
      const certifyStage = new CertifyStageUseCase(records, new ReviewCertificatesUseCase(records));

      return certifyStage.execute(name, phase);
    });
  }

  static reviewCertificates(request: CliRequest): Promise<ControllerResult> {
    return this.stageAnswered(request, async (name, phase) => {
      const reviewCertificates = new ReviewCertificatesUseCase(this.certificates(request.workingDirectory, name));

      return reviewCertificates.execute(name, phase);
    });
  }

  private static stageAnswered(
    { args }: CliRequest, serve: (name: string, phase: number | undefined) => Promise<StageCertificationParams | { refused: string }>,
  ): Promise<ControllerResult> {
    return this.answered("broken", QualityException, async () => {
      const [name, asked] = args.filter((arg) => !arg.startsWith("--"));

      if (!name || (asked !== undefined && !/^(?:0|[1-9]\d*)$/.test(asked)))
        return { failure: { kind: "invalid", message: "Name the change and, to certify one alone, the number of its phase." } };

      const phase = asked === undefined ? undefined : Number(asked);
      const data = await serve(name, phase);
      if (!("phases" in data)) return { failure: { kind: "invalid", message: data.refused } };

      return this.toldAs(data, data.certified, args.includes("--json") ? [JSON.stringify(data)] : this.stageLines(data, phase));
    });
  }

  static certifyLine(request: CliRequest): Promise<ControllerResult> {
    if (request.args.includes("--prove")) return this.proveLine(request);
    if (request.args.includes("--check")) return this.reviewLine(request);

    return this.lineAnswered(request, async (records, review, product) => {
      const certifyLine = new CertifyLineUseCase(records, review);

      return certifyLine.execute(product);
    });
  }

  static reviewLine(request: CliRequest): Promise<ControllerResult> {
    return this.lineAnswered(request, async (records, _review, product) => {
      const reviewLine = new ReviewLineUseCase(records, new ReviewCertificatesUseCase(records));

      return reviewLine.execute(product);
    });
  }

  static proveLine(request: CliRequest): Promise<ControllerResult> {
    return this.lineAnswered(request, async (records, review, product) => {
      const proveLine = new ProveLineUseCase(records, review);

      return proveLine.execute(product);
    });
  }

  private static lineAnswered(
    { args, workingDirectory: root }: CliRequest,
    serve: (records: CertificateRepositoryImplementation, review: ReviewLineUseCase, product: string | undefined) => Promise<LineCertificationParams>,
  ): Promise<ControllerResult> {
    return this.answered("broken", QualityException, async () => {
      await this.initialize();

      const records = this.certificates(root);
      const data = await serve(records, new ReviewLineUseCase(records, new ReviewCertificatesUseCase(records)), this.namedLine());

      const lines = args.includes("--json") ? [JSON.stringify(data)] : [
        ...data.zones.flatMap((zone) => this.zoneLines(zone)),
        ...data.unheld.map((subject) => `a commit attests ${ClosingCommitValueObject.nameOf(subject)} and it does not pass`),
        ...data.refused.map((reason) => `not attested: ${reason}`),
        ...(data.commit ? [`attested by ${data.commit}`] : []),
        `${data.certified ? "certified" : "not certified"}: ${data.zones.filter(({ state }) => state === "current").length} of ${data.zones.length} parts`,
      ];

      return this.toldAs(data, data.certified && !data.unheld.length && !data.refused.length, lines);
    });
  }

  private static toldAs(data: unknown, holds: boolean, lines: string[]): ControllerResult {
    return holds ? { data, lines } : { data, lines, failure: { kind: "broken", message: "" } };
  }

  /** What a certification says of a change: its phases, what each lacks and with which command it is proved again. */
  private static stageLines({ change, phases, unowned, certified, refused, marks, mayStart }: StageCertificationParams, asked: number | undefined): string[] {
    const command = (phase: number | undefined) => `pnpm exec factory stage certify ${change}${phase === undefined ? "" : ` ${phase}`}`;
    const told = phases.filter(({ number }) => asked === undefined || number === asked);

    return [
      ...told.flatMap(({ title, closed, certified, commit, zones, demands }) => [
        `${certified ? "certified" : closed ? "closed, not certified" : "not closed"}: ${title}${commit ? ` — ${commit}` : ""}`,
        ...zones.flatMap((zone) => this.zoneLines(zone)).map((line) => `  ${line}`),
        ...[...new Set(demands.map((zone) => zone.phase))].flatMap((awaited) => [
          `  it waits for phase ${awaited}: prove it again with \`${command(awaited)}\``,
          // Over the whole change, that phase says it by itself.
          ...(asked === undefined ? [] : demands.filter((zone) => zone.phase === awaited).flatMap((zone) => this.zoneLines(zone)).map((line) => `    ${line}`)),
        ]),
      ]),
      ...(asked === undefined && unowned.length ? ["built by no phase:", ...unowned.flatMap((zone) => this.zoneLines(zone)).map((line) => `  ${line}`)] : []),
      ...refused.map((reason) => `not closed: ${reason}`),
      ...marks.flatMap(({ phase, mark }) => mark === "none" ? [] : [mark === "written" ? `the issue of phase ${phase} is marked closed` : `the issue of phase ${phase} is not marked closed: GitHub did not answer, or the change is not published from this checkout`]),
      `may start now: ${mayStart.map((number) => `phase ${number}`).join(", ") || "no phase"}`,
      `${certified ? "certified" : "not certified"}: ${change}${asked === undefined ? "" : `, phase ${asked}`}`,
    ];
  }

  private static zoneLines({ subject, state, commit, moved, findings }: ZoneReadingParams, note = ""): string[] {
    const said = [
      commit ? `attested by ${commit}` : state === "current" ? "passed in this checkout, attested by no commit" : "",
      moved.length ? `changed: ${moved.join(", ")}` : "", note,
    ].filter(Boolean);

    return [`${state}: ${ClosingCommitValueObject.nameOf(subject)}${said.length ? ` — ${said.join("; ")}` : ""}`, ...findings.flatMap((finding) => finding.split("\n").map((line) => `  ${line}`))];
  }

  private static namedLine(): string | undefined {
    return this.line() || undefined;
  }

  /** The certificates of a checkout. With a change, a product is made of what that change builds in it: one whose schema builds no code has no part to prove. */
  private static certificates(root: string, change?: string): CertificateRepositoryImplementation {
    const { products, schema } = this;
    const order = change === undefined ? undefined : this.workOrders(root).readChange(root, change);
    const crosses = (order?.products.length ?? 0) > 1;

    const places = new ProductPlaceAdapter(root, {
      async sourceOf(line) {
        if (crosses && line === undefined) return undefined;
        if (line && (await products.legacyProducts(root)).some(({ name }) => name === line)) return undefined;

        const builtBy = order?.schema && !crosses ? (await schema.loadSchema(order.schema)).workstreams : undefined;
        if (builtBy && !Object.keys(builtBy).length) return undefined;

        const product = await products.productOf(root, line);
        const others = await products.projectProducts(root);

        return {
          name: product.name, root: product.root, config: product.config,
          elsewhere: others.filter(({ name }) => name !== product.name).map((other) => `${other.root}/**`),
          workstreams: builtBy ?? (await schema.loadSchema(product.schema)).workstreams,
        };
      },
      ...(runtime.isFactoryRepository(root) ? { own: { rules: ["schemas/**"], release: "factory-" } } : {}),
    });

    const git = new ClosingCommitAdapter(root, {
      refusedOf: () => this.plant<PlantRefusedCommit>("refusedCommit")(root),
      routeOf: async (name) => await this.plant<PlantRouteOf>("routeOf")(root, name) ?? undefined,
      markClosed: (name, phase) => this.plant<PlantMarkClosed>("markClosed")(root, name, phase),
    });

    return new CertificateRepositoryImplementation(git, places, new ZoneRunAdapter(root));
  }

  static async rules(request: CliRequest): Promise<ControllerResult> {
    await this.initialize();

    const root = request.workingDirectory;

    const data = await new ReviewRulesUseCase().execute(
      this.recordedLedger(root), this.installedLedger(), this.deterministicIds(), (wanted) => this.brokenBy(root, wanted),
    );

    if (request.args.includes("--json")) return { data, lines: [JSON.stringify(data)] };

    const lines = data.map(({ rule, change, files }) => `${change}: ${rule}${files.length ? ` — ${files.join(", ")}` : ""}`);

    return { data, lines: lines.length ? lines : ["the rules are the ones the project last passed"] };
  }

  static async verify(request: CliRequest): Promise<ControllerResult> {
    const { args, workingDirectory: root } = request;
    const [requested] = args;
    const order = this.activeOrder(root, requested, "Name the change to verify.");
    if ("failure" in order) return order;
    const { name } = order;

    const procedures: NonNullable<InspectionOptions["procedures"]> = {};
    const proved = args.flatMap((arg, i) => arg === "--proved" && args[i + 1] ? [args[i + 1]!] : []);

    for (const [i, arg] of args.entries()) {
      if (arg !== "--procedure") continue;

      const match = /^(.+)=(passed|failed)$/.exec(args[i + 1] ?? "");

      if (!match) {
        return { failure: { kind: "invalid", message: "Say how a procedure went as --procedure <slug>@<environment>=<passed|failed>." } };
      }

      procedures[match[1]!] = match[2] === "passed" ? "passed" : "failed";
    }

    const inspect = new InspectSaga({
      loadProcess: (name) => this.loadProcess(root, name),
      inspect: async (name, options, repository) => (await this.inspect({ ...request, args: [name] }, options, repository)).data,
      raise: (name, finding) => this.raiseFeedback(root, name, finding),
    });

    const data = await inspect.execute(name, { procedures, proved });
    const passed = data.scenarios.filter(({ result }) => result === "passed").length;
    const { review, e2e } = data;

    const lines = [
      `${data.verdict}: ${name}`,
      `- scenarios: ${passed} of ${data.scenarios.length} matched to a passing test`,
      ...data.scenarios.filter(({ vouchedBy }) => vouchedBy).map(({ spec }) => `  by the person's word: ${spec}`),
      ...data.unproved.map(({ result, spec, scenario }) => `  ${result}: ${spec} · ${scenario || "no generated test ran"}`),
      `- checks: ${data.failing.length ? `failing in ${data.failing.map(({ workstream }) => workstream).join(", ")}` : "every check passes"}`,
      `- review: ${review.state === "run" ? `run, ${review.warnings.length} warning(s)` : `${review.state} (${review.note})`}`,
    ];

    if (e2e?.length) lines.push(`- end-to-end: ${e2e.filter(({ result }) => result === "passed").length} of ${e2e.length} passing`);

    lines.push(
      ...data.procedures.map(({ slug, env, treatment, outcome }) => `- procedure ${slug} in ${env}: ${treatment}${outcome ? `, ${outcome}` : ""}`),
      `- evidence: ${this.plant<PlantInspection["certificateFiles"]>("certificateFiles")(root).evidencePath(name)}`,
    );

    return data.verdict === "verified" ? { data, lines } : { data, lines, failure: { kind: "broken", message: "" } };
  }

  private static async inspect(request: CliRequest, options: InspectionOptions, repository: FinalInspectionRepositoryInterface): Promise<ControllerResult<InspectionOutcome> & { data: InspectionOutcome }> {
    const [name] = request.args;

    return { data: await new InspectWorkOrderUseCase(repository).execute(name!, options) };
  }

  static async gate(request: CliRequest): Promise<ControllerResult> {
    if (request.args.includes("--helper")) return this.isBuilder(request) ? this.gateBuilder(request) : this.gateHelper(request);

    const turn = this.holding(request, false, (records) => new HoldTurnUseCase(records));

    return this.verdictOf(await turn.execute(this.sessionOf(request)));
  }

  static async gateHelper(request: CliRequest): Promise<ControllerResult> {
    const stages = this.holding(request, true, (records) => new HoldStageUseCase(records));

    return this.verdictOf(await stages.execute(this.sessionOf(request)));
  }

  static async gateBuilder(request: CliRequest): Promise<ControllerResult> {
    const { agent_type: agentType, stop_hook_active: sentBack } = request.input;
    const { repository } = this.hold(this.projectRoot(request), true);

    return this.verdictOf(await new HoldBuilderUseCase(repository).execute(String(agentType), this.sessionOf(request), sentBack === true));
  }

  /** Whether the helper that stops is of a type setup wrote for the phases. */
  private static isBuilder({ input }: CliRequest): boolean {
    return typeof input.agent_type === "string" && input.agent_type.startsWith("factory-");
  }

  static async wait(request: CliRequest): Promise<ControllerResult> {
    const [name] = request.args;
    const flag = request.args.indexOf("--on");
    const waitsOn = flag === -1 ? undefined : request.args[flag + 1];

    if (!name || name.startsWith("--")) return { failure: { kind: "invalid", message: "Name the change whose phase waits." } };
    if (waitsOn !== "helper" && waitsOn !== "person") return { failure: { kind: "invalid", message: "Say what the phase waits on: --on helper or --on person." } };

    const { repository, loadStages } = this.hold(request.workingDirectory);
    const stages = await loadStages();
    const found = stages.find((stage) => stage.name === name);

    if (!found) return { failure: { kind: "invalid", message: `${name} is not in implementation. Changes in implementation: ${stages.map((stage) => stage.name).join(", ") || "none"}` } };

    return this.answered("invalid", QualityException, async () => {
      const awaiting = await new AwaitStageUseCase(repository).execute(found, waitsOn === "helper" ? "a helper" : "the person");
      const end = awaiting.waitsOn === "a helper" ? "a helper finishes with the checks passing" : `the task "${awaiting.task}" is ticked`;

      return { data: awaiting, lines: [`${name}: ${awaiting.phase} waits on ${awaiting.waitsOn} until ${end}`] };
    });
  }

  /** The saga that judges the finish of a helper, or of the main agent, with the use case that serves it. */
  private static holding(
    request: CliRequest, helper: boolean, serve: (records: StageHoldRepositoryInterface) => HoldStageUseCase | HoldTurnUseCase,
  ): HoldStageSaga {
    const { repository, loadStages, raise } = this.hold(this.projectRoot(request), helper);
    const check = serve(repository);

    return new HoldStageSaga({ loadStages, check: check.execute.bind(check), raise });
  }

  private static sessionOf({ input }: CliRequest): string | undefined {
    return typeof input.session_id === "string" ? input.session_id : undefined;
  }

  private static verdictOf(data: StageHoldValueObject): ControllerResult {
    return data.held
      ? { data, warnings: data.reasons, failure: { kind: "refused", message: "" } }
      : { data, warnings: data.reasons };
  }

  private static workOrders(root: string): OpenSpecAdapter {
    return new OpenSpecAdapter(root);
  }

  private static drawingProjection(root: string): DrawingProjectionAdapter {
    return new DrawingProjectionAdapter(this.workOrders(root));
  }

  private static initialize(): Promise<void> {
    return this.plant<PlantProject>("project").initialize();
  }

  private static line(): string {
    return this.plant<PlantProject>("project").product.name;
  }

  private static get products() {
    return this.plant<PlantEngineering["products"]>("products");
  }

  private static get schema() {
    return this.plant<PlantEngineering["schema"]>("schema");
  }

  private static get gaugeLayout() {
    return this.plant<PlantInspection["gaugeLayout"]>("gaugeLayout");
  }

  private static drawings(root: string) {
    const generated = this.gaugeLayout;
    const exampleFile = this.plant<PlantInspection["exampleFile"]>("exampleFile");
    const project = this.plant<PlantProject>("project");
    const schema = this.schema;
    const schemaYaml = this.plant<PlantEngineering["schemaYaml"]>("schemaYaml");
    const projectDrawings = this.plant<PlantInspection["projectDrawings"]>("projectDrawings");

    return new GherkinAdapter({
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
      mergedSpecs: projectDrawings,
      DEVELOPING: paths.DEVELOPING,
      PROJECT_ROOT: root,
      config: project.config,
      loadSchema: schema.loadSchema,
      schemaNames: schema.schemaNames,
      emitSchema: schemaYaml.emitSchema,
      schemaFiles: schemaYaml.schemaFiles,
    });
  }

  private static gauges(): GaugeRunAdapterInterface {
    return this.plant<PlantInspection["test"]>("test");
  }

  private static lint(root: string): LintAdapter {
    const project = this.plant<PlantProject>("project");
    const graph = this.plant<PlantEngineering["graph"]>("graph");
    const rules = this.plant<PlantInspection["rules"]>("rules");
    const generate = this.drawings(root);

    return new LintAdapter({
      fileOf: this.plant<PlantInspection["examples"]>("examples").fileOf,
      generate: generate.generate,
      withUpstream: graph.withUpstream,
      runFiles: new RunFilesAdapter(root),
      PROJECT_ROOT: root,
      architecture: project.architecture,
      config: project.config,
      product: project.product,
      archunitRules: rules.archunitRules,
      graphFiles: rules.graphFiles,
    });
  }

  private static rulesRecord(root: string): string {
    return path.join(root, this.plant<PlantProject>("project").product.root, ".factory-rules.json");
  }

  private static recordedLedger(root: string): RulesLedgerParams | undefined {
    const file = this.rulesRecord(root);

    return fileSystem.existsSync(file)
      ? RulesRecordSchema.parse(JSON.parse(fileSystem.readFileSync(file, "utf8"))).rules
      : undefined;
  }

  private static installedLedger(): RulesLedgerParams {
    const project = this.plant<PlantProject>("project");
    const rules = this.plant<PlantInspection["rules"]>("rules");

    return rules.ledger(project.architecture, project.EXAMPLE_FILES, project.RUBRICS);
  }

  private static recordRules(root: string, ledger: RulesLedgerParams): void {
    replaceFile(this.rulesRecord(root), `${JSON.stringify({ rules: ledger }, null, 2)}\n`, root);
  }

  private static deterministicIds(): Set<string> {
    const rules = this.plant<PlantInspection["rules"]>("rules");

    return rules.deterministicIds(this.plant<PlantProject>("project").architecture);
  }

  private static brokenBy(root: string, wanted: Set<string>): Promise<Map<string, string[]>> {
    return this.lint(root).brokenBy(wanted);
  }

  private static async loadProcess(root: string, name: string): Promise<FinalInspectionRepositoryInterface> {
    const workOrders = this.workOrders(root);
    const products = this.products;
    const schema = this.schema;
    const generated = this.gaugeLayout;
    const certificateFiles = this.plant<PlantInspection["certificateFiles"]>("certificateFiles");
    const environment = new EnvironmentAdapter();
    const order = workOrders.readChange(root, name);
    if (!order) throw new QualityException(`no active change is called ${name}`);

    if (!order.schema || !schema.schemaNames().includes(order.schema))
      throw new QualityException(
        `the change ${name} was made with the schema ${order.schema ?? "(none)"}, which this package does not define; schemas: ${schema.schemaNames().join(", ")}`,
      );

    const { products: named } = order;
    const workOrderProcess = await schema.loadSchema(order.schema);
    const legacy = (await products.legacyProducts(root)).find(({ name }) => named.includes(name));

    if (legacy && (workOrderProcess.definition.workstreams.length || named.length > 1))
      throw new QualityException(`the product ${legacy.name} is legacy: change it with a schema that builds no product code`);

    const crosses = named.length > 1;
    const loadEnv = environment.loadEnv(root, runtime.environment());

    // A change of one product is built with its own schema; in one of several, each product with its.
    const lines = legacy ? [] : await Promise.all((named.length ? named : [undefined]).map(async (line) => {
      const product = await products.productOf(root, line);
      const lineProcess = await schema.loadSchema(product.schema);

      return {
        name: product.name, root: product.root, config: product.config,
        layout: await generated.layoutOf(root, line),
        hasRubric: lineProcess.rubrics.length > 0,
        workstreams: Object.entries((crosses ? lineProcess : workOrderProcess).workstreams).map(([workstream, definition]) => ({ workstream, definition })),
        idOf: (workstream: string) => new WorkCenterValueObject({ line: crosses ? product.name : undefined, workstream }).id,
      };
    }));

    const lineOf = (spec: string) => crosses ? lines.find(({ name }) => spec.startsWith(`${name}/`)) : lines[0];
    const audited = lines.filter(({ hasRubric }) => hasRubric);
    const keyVariables = [...new Set((audited.length ? audited : lines).map(({ config }) => config.review.keyVariable))];
    if (!keyVariables.length) keyVariables.push(workOrderProcess.definition.defaults.review.keyVariable);
    const missingKey = keyVariables.find((variable) => !loadEnv[variable]);

    const plan = parsePlan(order.plan ?? "");

    const zones = lines.map((line) => ({
      ...line,
      zones: line.workstreams.flatMap(({ workstream, definition }) =>
        definition.layers(line.config).flatMap((layer) =>
          (layer.fallow?.zones ?? []).map(({ patterns }) => ({ id: line.idOf(workstream), patterns })),
        ),
      ),
    }));

    const adapter = new FinalInspectionAdapter(root, {
      lines: named,
      audited: named.length ? audited.map(({ name }) => name) : [],
      auditEnvironment: { ...runtime.environment(), ...Object.fromEntries([...keyVariables, "FACTORY_DECISIONS_ENDPOINT"].map((variable) => [variable, loadEnv[variable]])) },
      findWorkstream: (file, name) => zones.filter((line) => !name || line.name === name).flatMap((line) => {
        // The output of a product's check may name its files from its own folder.
        const relative = line.name && file.startsWith(`${line.root}/`) ? file.slice(line.root.length + 1) : file;

        return line.zones.find(({ patterns }) => patterns.some((pattern) => path.matchesGlob(relative, pattern)))?.id ?? [];
      })[0],
      snapshot: {
        name,
        repository: lines.some(({ layout }) => layout.repository),
        drawings: order.deltaSpecs.map((file) => {
          const spec = file.replace(/^specs\//, "").replace(/\/spec\.md$/, "");
          const source = path.join(order.dir, file);
          const text = fileSystem.readFileSync(source, "utf8");
          const layout = lineOf(spec)?.layout;
          const gauge = layout && generated.testOf(spec, layout);
          const suite = path.join("test", HarnessAdapter.paths.schemaTests, spec + ".test.ts");

          if (!gauge && layout?.repository && fileSystem.existsSync(path.join(root, suite)))
            return { spec, text, gauge: suite, expected: GherkinAdapter.scenariosOfDelta(source) };

          return { spec, text, gauge };
        }),
        workstreams: !plan.phases.some((phase) => phase.tasks.length) ? [] : lines.flatMap(({ workstreams, idOf }) =>
          workstreams.map(({ workstream, definition }) => ({
            id: idOf(workstream),
            tests: definition.tests ?? [],
          }))),
        procedures: plan.procedures.map((block) => ({
          slug: block.slug,
          environments: (tagOf(block, "env")?.value ?? "").split(",").filter(Boolean),
          declined: tagOf(block, "probed")?.value === "declined",
        })),
        review: { hasRubric: audited.length > 0, keyVariable: missingKey ?? keyVariables[0]!, configured: missingKey === undefined },
        tickedTasks: plan.phases.flatMap(({ tasks }) => tasks.filter(({ done }) => done).map(({ text, workstream }) => ({
          text, workstream, root: crosses && workstream ? lineOf(workstream)?.root : undefined,
        }))),
      },
    }, certificateFiles(root));

    return new FinalInspectionRepositoryImplementation(adapter);
  }

  private static async raiseFeedback(root: string, name: string, finding: FindingParams): Promise<void> {
    this.plant<PlantRecordFeedback>("recordFeedback")(root, name, finding);
  }

  private static hold(root: string, helper = false): {
    repository: StageHoldRepositoryInterface;
    loadStages(): Promise<BuildingStageParams[]>;
    raise(change: string, findings: string[]): Promise<void>;
  } {
    const doctor = this.plant<PlantDoctor>("doctor");
    const readEvidence = this.plant<PlantInspection["readEvidence"]>("readEvidence");
    const digestOf = this.plant<PlantInspection["digestOf"]>("digestOf");
    const recordFeedback = this.plant<PlantRecordFeedback>("recordFeedback");
    const projects = this.products;

    const repository = new StageHoldRepositoryImplementation(new StageHoldAdapter(root, {
      github: {
        keepsArtifacts: async () => (await projects.readProjectConfig(root))?.artifacts?.place === "github",
        fingerprintOf: (files) => ChangeFilesValueObject.fingerprintOfFiles(files),
      },
      async hasCurrentVerification(name) {
        const evidence = readEvidence(root, name);

        return evidence?.verdict === "verified" && evidence.digest === await digestOf(root, name);
      },
      installed: () => doctor.readInstalled(root)?.installed,
      linked: (process) => doctor.schemaLinkHolds(root, process),
      hooks: (agent) => doctor.unwiredGuards(root, agent),
      places: doctor.PLACES,
    }));

    return {
      repository,
      loadStages: () => this.loadStages(root, repository, helper),
      async raise(change, findings) { recordFeedback(root, change, { source: "the completion gate", names: change, findings }); },
    };
  }

  private static async loadStages(root: string, records: StageHoldRepositoryInterface, helper: boolean): Promise<BuildingStageParams[]> {
    const workOrders = this.workOrders(root);
    const workOrdersInProgress = await this.plant<PlantBuildingWorkOrders>("buildingWorkOrders")(root);

    return Promise.all(workOrdersInProgress.map(async ({ name, schema: process, products: named, plan }) => {
      const { owner, number: started } = await records.readRecord(name);
      const route = await this.plant<PlantRouteOf>("routeOf")(root, name);

      return {
        name, process, ...(named.length > 1 ? {} : { line: named[0] }), phases: plan.phases,
        pendingFeedback: workOrders.raised(root, name).length > 0, helper, ...(owner ? { owner } : {}),
        ...(started ? { started } : {}), route: { mayStart: route?.mayStart ?? [] },
      };
    }));
  }
}
