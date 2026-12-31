import { ChangeFilesValueObject } from "../../../shared/domain/value-objects/change-files.value-object.ts";
import { declaredCheckpointsOf, type DeclaredCheckpointParams } from "../../../shared/domain/schemas/configuration.schema.ts";
import { headingsOf, parsePlan, stepsOf, tagOf, type BlockParams } from "../../../shared/domain/schemas/plan-document.schema.ts";
import { ModuleRootsValueObject } from "../../../shared/domain/value-objects/module-roots.value-object.ts";
import { optionValues } from "../../../shared/framework/command.ts";
import { WorkCenterValueObject } from "../../../shared/domain/value-objects/work-center.value-object.ts";
import { BaseController, type CliRequest } from "../../../shared/framework/router/index.ts";
import { AnswerCheckpointUseCase } from "../../application/use-cases/answer-checkpoint.use-case.ts";
import { BriefCheckpointUseCase } from "../../application/use-cases/brief-checkpoint.use-case.ts";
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
import { InspectWorkOrderUseCase } from "../../application/use-cases/inspect-work-order.use-case.ts";
import { MakeGaugesUseCase } from "../../application/use-cases/make-gauges.use-case.ts";
import { RunGaugesUseCase } from "../../application/use-cases/run-gauges.use-case.ts";
import { RunQualityControlUseCase } from "../../application/use-cases/run-quality-control.use-case.ts";
import type { RulesLedgerParams } from "../../domain/schemas/rules-ledger.schema.ts";
import { ReviewRulesUseCase } from "../../application/use-cases/review-rules.use-case.ts";
import type { ControllerResult } from "../../../shared/framework/router/controller-result.ts";
import type { PlantBuildingWorkOrders, PlantDoctor, PlantEngineering, PlantInspection, PlantMarkClosed, PlantProject, PlantRecordFeedback, PlantRefusedCommit, PlantRouteOf } from "../../../plant-types.ts";
import * as path from "node:path";
import { z } from "zod";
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
import { TestKindSchema, type LineCertificationParams, type StageCertificationParams, type ZoneReadingParams } from "../../domain/schemas/certificate.schema.ts";
import type { BuildingStageParams } from "../../domain/schemas/stage-hold.schema.ts";
import { ClosingCommitValueObject } from "../../domain/value-objects/closing-commit.value-object.ts";
import { CHANGES } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import type { CheckpointProjectResponse } from "../../infrastructure/adapter-interfaces/checkpoint-file.adapter-interface.ts";
import { CheckpointFileAdapter } from "../../infrastructure/adapters/checkpoint-file.adapter.ts";
import { CheckpointRunAdapter } from "../../infrastructure/adapters/checkpoint-run.adapter.ts";
import { CheckpointRepositoryImplementation } from "../../infrastructure/repository-implementations/checkpoint.repository-implementation.ts";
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

import type { StageHoldRepositoryInterface } from "../../application/repository-interfaces/stage-hold.repository-interface.ts";
import type { CheckpointRepositoryInterface } from "../../application/repository-interfaces/checkpoint.repository-interface.ts";
import { CheckpointKindSchema, inRanges, parseHandedIn, type CheckpointBriefParams, type CheckpointDefectParams, type CheckpointFaultParams, type CheckpointReadingParams, type HandedInParams, type VerdictParams } from "../../domain/schemas/checkpoint.schema.ts";
import { CheckpointRouteValueObject } from "../../domain/value-objects/checkpoint-route.value-object.ts";
import { InspectSaga } from "../sagas/inspect.saga.ts";
import type { StageHoldValueObject } from "../../domain/value-objects/stage-hold.value-object.ts";
import { HoldStageSaga } from "../sagas/hold-stage.saga.ts";

import { ProjectDrawingsUseCase } from "../../application/use-cases/project-drawings.use-case.ts";
import { DrawingProjectionRepositoryImplementation } from "../../infrastructure/repository-implementations/drawing-projection.repository-implementation.ts";

import type { DrawingProjection } from "../../application/repository-interfaces/drawing-projection.repository-interface.ts";

const runtime = new paths.ProcessAdapter();

const fileSystem = new FileSystemAdapter();

const SCOPES = ["--workstream", "--layer", "--module", "--whole"];

/** The number every process gives its standard input. */
const STANDARD_INPUT = 0;

/** The characters of a note that the verdict holds as data. */
const NOTE_SHOWN = 300;

/** Who raises what a verification finds. */
const RAISES = "the verify phase";

type Inspected = Awaited<ReturnType<typeof InspectionController["readInspected"]>>;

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
    const { git, places } = this.attestation(root, change);

    return new CertificateRepositoryImplementation(git, places, new ZoneRunAdapter(root));
  }

  /** What says which files a product is made of, and which commits attest them. */
  private static attestation(root: string, change?: string): { git: ClosingCommitAdapter; places: ProductPlaceAdapter } {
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

    return { git, places };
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

  static async verify({ args, workingDirectory: root }: CliRequest): Promise<ControllerResult> {
    const [requested] = args;
    const order = this.activeOrder(root, requested, "Name the change to verify.");
    if ("failure" in order) return order;
    if (args.includes("--procedure")) return { failure: { kind: "invalid", message: "A walk is answered step by step, with `checkpoint answer <change> walk --from <file>`: there is no --procedure." } };

    const documents = this.workOrders(root);

    const inspect = new InspectSaga({
      loadProcess: (name) => this.loadProcess(root, name),
      inspect: (name, options, process) => this.inspect(name, options, process),
      clear: (name) => documents.closeSignal(name, RAISES),
      raise: async (name, { names, phase, findings }) => {
        await this.plant<PlantRecordFeedback>("recordFeedback")(root, name, {
          source: RAISES, names: phase === undefined ? names : `${names} (phase ${phase})`,
          findings: findings.map(({ finding, file, says }) => `${file ? `${finding}@${file}` : finding}: ${says}`),
        });
      },
    });

    return this.answered("invalid", QualityException, async () => {
      const data = await inspect.execute(order.name, { checkOnly: args.includes("--check"), proved: optionValues(args, "--proved") });
      const asData = args.includes("--json");

      if ("refused" in data) return { data, lines: asData ? [JSON.stringify(data)] : this.faultLines(data.refused), failure: { kind: "invalid", message: "" } };

      return this.toldAs(data, data.verdict === "verified", asData ? [JSON.stringify(this.verdictData(data))] : this.verdictLines(data));
    });
  }

  /**
   * The verdict as an agent reads it, which sees only so much of what a command prints: the names of the findings under their verdict,
   * whose brief tells them whole, the start of each note, and nothing of the proof, which the evidence keeps.
   */
  private static verdictData({ proof: _proof, checkpoints, raised, ...verdict }: VerdictParams) {
    return {
      ...verdict,
      checkpoints: checkpoints.map(({ note, findings, ...reading }) => ({
        ...reading, findings: Object.fromEntries((["not judged", "stands", "refuted"] as const).map((judged) => [judged, inRanges(this.namedAs({ findings }, judged))])),
        ...(note === undefined ? {} : { note: note.length > NOTE_SHOWN ? `${note.slice(0, NOTE_SHOWN)}…` : note }),
      })),
      raised: raised.map(({ findings, ...feedback }) => ({ ...feedback, findings: inRanges(findings.map(({ finding }) => finding)) })),
    };
  }

  static briefCheckpoint(request: CliRequest): Promise<ControllerResult> {
    const { args } = request;
    const [family] = optionValues(args, "--family");
    const [part] = optionValues(args, "--part");
    const findings = optionValues(args, "--finding");

    return this.checkpointAnswered(request, async (name, checkpoint, checkpoints, route) => {
      if ((args.includes("--family") && !family) || (args.includes("--part") && !/^[1-9]\d*$/.test(part ?? "")) || (args.includes("--finding") && !findings.length))
        return { failure: { kind: "invalid", message: "Name the family with --family <family> and its part with --part <number>, counted from 1, or each finding to judge with --finding <finding>." } };

      const brief = new BriefCheckpointUseCase(checkpoints);
      const data = await brief.execute(name, checkpoint, { family, ...(part ? { part: Number(part) } : {}), ...(findings.length ? { findings } : {}) });
      const json = args.includes("--json") ? [JSON.stringify(data)] : undefined;

      if ("refused" in data) {
        const lines = json ?? [`${checkpoint}: ${data.refused}; ${this.briefRepair(name, route, checkpoint, family)}`];

        return { data, lines, failure: { kind: "invalid", message: "" } };
      }

      return { data, lines: json ?? this.toldBrief(data) };
    });
  }

  static answerCheckpoint(request: CliRequest): Promise<ControllerResult> {
    const [from] = optionValues(request.args, "--from");

    return this.checkpointAnswered(request, async (name, checkpoint, checkpoints) => {
      if (!from) return { failure: { kind: "invalid", message: "Name the file that holds the answers with --from <file>, or give them on the standard input with --from -." } };

      const answer = new AnswerCheckpointUseCase(checkpoints);
      const data = await answer.execute(name, checkpoint, this.handedIn(request.workingDirectory, from));

      return this.toldAs(data, !data.refused.length, [`taken: ${data.taken}`, ...data.refused.map((reason) => `refused: ${reason}`), `still open: ${data.open} cell(s)`]);
    });
  }

  /** What both entries of a checkpoint ask first: a change, the name of a checkpoint, and declarations with no fault. */
  private static async checkpointAnswered(
    { args, workingDirectory: root }: CliRequest,
    serve: (name: string, checkpoint: string, checkpoints: CheckpointRepositoryInterface, route: CheckpointRouteValueObject) => Promise<ControllerResult>,
  ): Promise<ControllerResult> {
    const [requested, checkpoint] = args;
    const order = this.activeOrder(root, requested, "Name the change that is verified.");
    if ("failure" in order) return order;
    if (!checkpoint || checkpoint.startsWith("--")) return { failure: { kind: "invalid", message: "Name the checkpoint after the change." } };

    return this.answered("invalid", QualityException, async () => {
      const checkpoints = await this.checkpoints(root, order.name);
      const route = CheckpointRouteValueObject.from(await checkpoints.declaredFor(order.name));
      if (route.faults.length) return { data: { refused: route.faults }, lines: this.faultLines(route.faults), failure: { kind: "invalid", message: "" } };

      return serve(order.name, checkpoint, checkpoints, route);
    });
  }

  protected static async checkpoints(root: string, name: string): Promise<CheckpointRepositoryInterface> {
    return (await this.loadProcess(root, name)).checkpoints;
  }

  private static faultLines(faults: CheckpointFaultParams[]): string[] {
    return faults.map(({ checkpoint, fault, repair }) => `${checkpoint}: ${fault}; ${repair}`);
  }

  /** What to do about a brief that is refused. */
  private static briefRepair(change: string, { checkpoints }: CheckpointRouteValueObject, checkpoint: string, family: string | undefined): string {
    const run = checkpoints.find(({ name }) => name === checkpoint)?.run;
    if (!run) return `name one of: ${checkpoints.flatMap(({ name, run: { kind } }) => kind === "inspection" || kind === "walk" ? name : []).join(", ")}`;
    if ("families" in run && family && !run.families.includes(family)) return `name one of: ${run.families.join(", ")}`;

    return `see where it stands with \`pnpm exec factory work-order inspect ${change}\``;
  }

  private static toldBrief(data: Exclude<Awaited<ReturnType<BriefCheckpointUseCase["execute"]>>, { refused: string }>): string[] {
    if ("families" in data) return data.families.map(({ family, open, parts }) => `${family}: ${open} open cell(s) in ${parts.length} part(s)`);
    if ("cells" in data) return this.briefLines(data);
    const placeOf = ({ cell, file, line }: CheckpointDefectParams) => `${cell}${file ? ` at ${[file, line].filter(Boolean).join(":")}` : ""}`;

    return [
      `${data.checkpoint} of ${data.change}: ${data.findings.length} finding(s) to judge`,
      ...data.findings.flatMap((found) => [
        "", `${found.finding}, ${found.verdict}: ${placeOf(found)}`,
        `- expected, in ${found.expected.path}: ${found.expected.quote}`, `- seen: ${found.observed}`,
      ]),
      ...(data.others.length ? ["", "others in the same files:", ...data.others.map((found) => `- ${found.finding}, ${found.verdict}: ${placeOf(found)}: ${found.observed}`)] : []),
      "", `hand in the verdicts with: ${data.answers}`,
    ];
  }

  private static briefLines({ change, checkpoint, family, part, parts, round, pass, text, reads, changed, cells, found, answers }: CheckpointBriefParams): string[] {
    const listed = (title: string, items: string[]) => items.length ? ["", `${title}:`, ...items.map((item) => `- ${item}`)] : [];

    return [
      `${checkpoint} of ${change}: family ${family}, part ${part} of ${parts}, round ${round}, pass ${pass}`,
      "", ...text.trimEnd().split("\n"),
      ...listed("reads", reads),
      ...listed("changed since it was judged", changed),
      ...(cells.length ? listed("open cells", cells.map(({ cell, asks, files, optional }) => `${cell}: ${asks} (${files.join(", ")})${optional ? ", optional" : ""}`)) : ["", "no cell is open"]),
      ...listed("already found, so `clear` says that there is nothing else", found.map(({ finding, verdict, reason, cell, file, line, observed }) =>
        `${finding}, ${verdict}${reason ? `: ${reason}` : ""}: ${cell}${file ? ` at ${[file, line].filter(Boolean).join(":")}` : ""}: ${observed}`)),
      "", `hand in the answers with: ${answers}`,
    ];
  }

  /** What an inspector hands in, from a file or from the standard input. */
  private static handedIn(root: string, from: string): HandedInParams {
    try {
      return parseHandedIn(fileSystem.readFileSync(from === "-" ? STANDARD_INPUT : path.resolve(root, from), "utf8"));
    } catch (cause) {
      const said = cause instanceof z.ZodError ? z.prettifyError(cause) : cause instanceof Error ? cause.message : String(cause);

      throw new QualityException(`the answers in ${from === "-" ? "the standard input" : from} cannot be read: ${said}. Hand in lines that start with \`cell:\` or \`finding:\`, or JSON with \`answers\`, \`findings\` or \`verdicts\``, { cause });
    }
  }

  private static inspect(
    name: string, options: { checkOnly: boolean; proved: string[] }, { records, checkpoints }: Awaited<ReturnType<typeof InspectionController["loadProcess"]>>,
  ): ReturnType<InspectWorkOrderUseCase["execute"]> {
    return new InspectWorkOrderUseCase(records, checkpoints).execute(name, options);
  }

  private static verdictLines(data: VerdictParams): string[] {
    const { scenarios } = data.proof;

    return [
      `${data.verdict}: ${data.change}`,
      ...data.checkpoints.flatMap((reading) => [
        `- ${reading.name}: ${[this.stateOf(reading), ...this.detailsOf(reading, data)].join(", ")}`,
        ...(reading.kind === CheckpointKindSchema.enum.scenarios ? [
          ...scenarios.filter(({ vouchedBy }) => vouchedBy).map(({ spec }) => `  by the person's word: ${spec}`),
          ...scenarios.filter(({ result }) => result !== "passed").map(({ result, spec, scenario }) => `  ${result}: ${spec} · ${scenario || "no generated test ran"}`),
        ] : []),
        ...(reading.note?.split("\n").map((line) => `  ${line}`) ?? []),
      ]),
      ...(data.evidence ? [`- evidence: ${data.evidence}`] : []),
      ...(data.checkpoints.some((reading) => reading.mayRun && (reading.open || this.namedAs(reading, "not judged").length)) ? ["run the pending ones with the workflow `factory-verify`"] : []),
    ];
  }

  private static stateOf({ state, kept, commit }: CheckpointReadingParams): string {
    const said = [...(kept ? ["kept"] : []), ...(commit ? [commit.slice(0, 7)] : [])];

    return `${state}${said.length ? ` (${said.join(", ")})` : ""}`;
  }

  /** The names of the findings of a checkpoint that were judged so. */
  private static namedAs({ findings }: Pick<CheckpointReadingParams, "findings">, judged: CheckpointDefectParams["verdict"]): string[] {
    return findings.filter(({ verdict }) => verdict === judged).map(({ finding }) => finding);
  }

  private static detailsOf(reading: CheckpointReadingParams, { checkpoints, raised, proof: { scenarios } }: VerdictParams): string[] {
    const { name, kind, state, waitsFor, moved, open, standing, families } = reading;
    const unjudged = this.namedAs(reading, "not judged").length;
    const isOfIt = (finding: string) => [name, ...families].includes(finding.replace(/-\d+$/, "")) || finding === name;
    const raisedOn = raised.filter(({ findings }) => findings.some(({ finding }) => isOfIt(finding))).map(({ names }) => names);
    const awaited = waitsFor.filter((other) => checkpoints.some((reading) => reading.name === other && reading.state !== "passed"));

    return [
      ...(kind === CheckpointKindSchema.enum.scenarios ? [`${scenarios.filter(({ result }) => result === "passed").length} of ${scenarios.length} matched to a passing test`] : []),
      ...(state === "waiting" ? [`for ${awaited.join(", ")}`] : []),
      ...(state !== "passed" && moved.length ? [`changed since: ${moved.join(", ")}`] : []),
      ...(open ? [`${open} cells in ${families.length} families`] : []),
      ...(unjudged ? [`${unjudged} finding(s) not judged`] : []),
      ...(standing ? [`${standing} finding(s) stand`] : []),
      ...(raisedOn.length ? [`raised on ${[...new Set(raisedOn)].join(", ")}`] : []),
    ];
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

  /** What the inspection of a change reads: how it is, and what its checkpoints keep. */
  private static async loadProcess(root: string, name: string) {
    const read = await this.readInspected(root, name);
    const { git, places } = this.attestation(root, name);
    const files = new CheckpointFileAdapter(root, { project: async () => this.checkpointProject(root, name, read) });

    const runs = new CheckpointRunAdapter(root, {
      audited: async () => read.lines.filter(({ rubrics }) => rubrics.length).map((line) => ({ name: line.name || undefined, rubrics: line.rubrics })),
    });

    return { records: this.finalInspection(root, name, read), checkpoints: new CheckpointRepositoryImplementation(git, places, files, runs) };
  }

  /** The change, its schema and the products it builds, each with its workstreams. */
  private static async readInspected(root: string, name: string) {
    const { products, schema, gaugeLayout } = this;
    const order = this.workOrders(root).readChange(root, name);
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

    // A change of one product is built with its own schema; in one of several, each product with its.
    const lines = legacy ? [] : await Promise.all((named.length ? named : [undefined]).map(async (line) => {
      const product = await products.productOf(root, line);
      const lineProcess = await schema.loadSchema(product.schema);
      const roots = ModuleRootsValueObject.of(product.config);
      const workstreams = Object.entries((crosses ? lineProcess : workOrderProcess).workstreams).map(([workstream, definition]) => ({ workstream, definition }));

      return {
        name: product.name, root: product.root,
        layout: await gaugeLayout.layoutOf(root, line),
        rubrics: lineProcess.rubrics,
        families: (crosses ? lineProcess : workOrderProcess).definition.families ?? [],
        workstreams,
        // Every pattern starts at the root of the project. The kinds of test that are no layer have the place the configuration gives them.
        layers: workstreams.flatMap(({ workstream, definition }) => {
          const layers = definition.layers(product.config).map(({ name: layer, fallow }) => ({ layer, workstream, patterns: (fallow?.zones ?? []).flatMap(({ patterns }) => patterns) }));
          const kinds = (definition.tests ?? []).filter((kind) => !layers.some(({ layer }) => layer === kind));

          return [...layers, ...kinds.map((kind) => ({ layer: kind, workstream, patterns: [roots.testPattern(kind)] }))];
        }),
        tests: TestKindSchema.options.map((kind) => roots.testPattern(kind)),
        idOf: (workstream: string) => new WorkCenterValueObject({ line: crosses ? product.name : undefined, workstream }).id,
      };
    }));

    return {
      order, lines, legacy, crosses, definition: workOrderProcess.definition,
      declared: this.declaredCheckpoints(await products.readProjectConfig(root) ?? {}),
      lineOf: (spec: string) => crosses ? lines.find(({ name }) => spec.startsWith(`${name}/`)) : lines[0],
    };
  }

  private static declaredCheckpoints(config: Parameters<typeof declaredCheckpointsOf>[0]): DeclaredCheckpointParams[] {
    try {
      return declaredCheckpointsOf(config);
    } catch (cause) {
      throw new QualityException(`the checkpoints in \`verification\` of the configuration cannot be read: ${cause instanceof Error ? cause.message : cause}`, { cause });
    }
  }

  /** The test that proves a delta spec: the generated one or, in this repository, the suite kept for it. */
  private static gaugeOf(root: string, file: string, { lineOf }: Inspected): { spec: string; gauge?: string; isSuite: boolean } {
    const spec = file.replace(/^specs\//, "").replace(/\/spec\.md$/, "");
    const layout = lineOf(spec)?.layout;
    const gauge = layout && this.gaugeLayout.testOf(spec, layout);
    const suite = path.join("test", HarnessAdapter.paths.schemaTests, spec + ".test.ts");
    const isSuite = !gauge && layout?.repository === true && fileSystem.existsSync(path.join(root, suite));

    return { spec, gauge: isSuite ? suite : gauge, isSuite };
  }

  private static procedureOf(block: BlockParams): { slug: string; environments: string[]; declined: boolean } {
    return {
      slug: block.slug,
      environments: (tagOf(block, "env")?.value ?? "").split(",").filter(Boolean),
      declined: tagOf(block, "probed")?.value === "declined",
    };
  }

  /** The plan and the delta specs are read each time it is asked: what a checkpoint starts may write them. */
  private static checkpointProject(root: string, name: string, read: Inspected): CheckpointProjectResponse {
    const { definition, legacy, lines, declared } = read;
    const folder = path.posix.join(CHANGES, name);
    const order = this.workOrders(root).readChange(root, name) ?? read.order;
    const text = order.plan ?? "";
    const plan = parsePlan(text);
    const headings = headingsOf(text);

    return {
      shipped: definition.checkpoints ?? [], declared,
      plan: { path: path.posix.join(folder, "plan.md"), text },
      specs: order.deltaSpecs.map((file) => {
        const { spec, gauge } = this.gaugeOf(root, file, read);

        return { spec, path: path.posix.join(folder, file), text: fileSystem.readFileSync(path.join(order.dir, file), "utf8"), test: gauge };
      }),
      procedures: plan.procedures.map((block) => ({ ...this.procedureOf(block), text: block.body, steps: stepsOf(text, block.slug) })),
      screens: plan.screens.map((block) => {
        const spike = tagOf(block, "spike")?.value;
        const page = tagOf(block, "page")?.value;

        return {
          slug: block.slug, spike: spike && path.posix.join(folder, spike),
          line: (headings.find(({ title }) => title.split(" ").slice(0, 2).join(" ") === `Screen: ${block.slug}`)?.line ?? 0) + 1,
          product: lines.find((line) => line.name && page?.startsWith(`${line.root}/`))?.name,
        };
      }),
      products: legacy ? [{ ...legacy, families: definition.families ?? [], rubric: "", layers: [], tests: [] }] : lines.map((line) => ({
        name: line.name || undefined, root: line.root, families: line.families, layers: line.layers, tests: line.tests,
        rubric: line.rubrics.map((file) => fileSystem.readFileSync(file, "utf8")).join("\n"),
      })),
      phases: plan.phases.flatMap(({ number, tasks }) => {
        const workstreams = [...new Set(tasks.flatMap(({ workstream }) => workstream ?? []))];

        return workstreams.length ? workstreams.map((workstream) => ({ number, workstream })) : [{ number }];
      }),
    };
  }

  private static finalInspection(root: string, name: string, read: Inspected): FinalInspectionRepositoryImplementation {
    const { order, lines, crosses, lineOf } = read;
    const plan = parsePlan(order.plan ?? "");

    return new FinalInspectionRepositoryImplementation(new FinalInspectionAdapter(root, {
      lines: order.products,
      findWorkstream: (file, name) => lines.filter((line) => !name || line.name === name).flatMap((line) => {
        // The output of a product's check may name its files from its own folder.
        const places = [file, path.posix.join(line.root, file)];
        const owner = line.layers.find(({ patterns }) => patterns.some((pattern) => places.some((place) => path.matchesGlob(place, pattern))));

        return owner ? line.idOf(owner.workstream) : [];
      })[0],
      snapshot: {
        name,
        repository: lines.some(({ layout }) => layout.repository),
        drawings: order.deltaSpecs.map((file) => {
          const { spec, gauge, isSuite } = this.gaugeOf(root, file, read);
          const source = path.join(order.dir, file);

          return { spec, text: fileSystem.readFileSync(source, "utf8"), gauge, ...(isSuite ? { expected: GherkinAdapter.scenariosOfDelta(source) } : {}) };
        }),
        workstreams: !plan.phases.some((phase) => phase.tasks.length) ? [] : lines.flatMap(({ workstreams, idOf }) =>
          workstreams.map(({ workstream, definition }) => ({
            id: idOf(workstream),
            tests: definition.tests ?? [],
          }))),
        procedures: plan.procedures.map((block) => this.procedureOf(block)),
        tickedTasks: plan.phases.flatMap(({ tasks }) => tasks.filter(({ done }) => done).map(({ text, workstream }) => ({
          text, workstream, root: crosses && workstream ? lineOf(workstream)?.root : undefined,
        }))),
      },
    }));
  }

  private static hold(root: string, helper = false): {
    repository: StageHoldRepositoryInterface;
    loadStages(): Promise<BuildingStageParams[]>;
    raise(change: string, findings: string[]): Promise<void>;
  } {
    const doctor = this.plant<PlantDoctor>("doctor");
    const recordFeedback = this.plant<PlantRecordFeedback>("recordFeedback");
    const projects = this.products;

    const repository = new StageHoldRepositoryImplementation(new StageHoldAdapter(root, {
      github: {
        keepsArtifacts: async () => (await projects.readProjectConfig(root))?.artifacts?.place === "github",
        fingerprintOf: (files) => ChangeFilesValueObject.fingerprintOfFiles(files),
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
