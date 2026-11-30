import { BaseController, type CliRequest } from "../../../shared/framework/router/index.ts";
import { HoldStageUseCase, type StageInspection } from "../../application/use-cases/hold-stage.use-case.ts";
import { type InspectionOptions, InspectWorkOrderUseCase } from "../../application/use-cases/inspect-work-order.use-case.ts";
import { MakeGaugesUseCase } from "../../application/use-cases/make-gauges.use-case.ts";
import { RunGaugesUseCase } from "../../application/use-cases/run-gauges.use-case.ts";
import { RunQualityControlUseCase } from "../../application/use-cases/run-quality-control.use-case.ts";
import type { RulesLedgerParams } from "../../domain/schemas/rules-ledger.schema.ts";
import { ReviewRulesUseCase } from "../../application/use-cases/review-rules.use-case.ts";
import type { Terminal } from "../../../shared/domain/schemas/io.schema.ts";

import { DrawingRepositoryImplementation } from "../../infrastructure/repository-implementations/drawing.repository-implementation.ts";
import { GaugeRunRepositoryImplementation } from "../../infrastructure/repository-implementations/gauge-run.repository-implementation.ts";
import { InspectionRepositoryImplementation } from "../../infrastructure/repository-implementations/inspection.repository-implementation.ts";
import type { GherkinAdapterInterface } from "../../infrastructure/adapter-interfaces/gherkin.adapter-interface.ts";
import type { GaugeRunAdapterInterface } from "../../infrastructure/adapter-interfaces/gauge-run.adapter-interface.ts";
import type { LintAdapterInterface } from "../../infrastructure/adapter-interfaces/lint.adapter-interface.ts";

import type { FinalInspectionRepositoryInterface } from "../../application/repository-interfaces/final-inspection.repository-interface.ts";
import type { StageHoldRepositoryInterface } from "../../application/repository-interfaces/stage-hold.repository-interface.ts";
import type { FindingParams } from "../../domain/schemas/inspect-work-order.schema.ts";
import { InspectSaga } from "../sagas/inspect.saga.ts";
import { HoldStageSaga } from "../sagas/hold-stage.saga.ts";

import { ProjectDrawingsUseCase } from "../../application/use-cases/project-drawings.use-case.ts";
import { DrawingProjectionRepositoryImplementation } from "../../infrastructure/repository-implementations/drawing-projection.repository-implementation.ts";
import type { DrawingProjectionAdapterInterface } from "../../infrastructure/adapter-interfaces/drawing-projection.adapter-interface.ts";
import type { OpenSpecAdapterInterface } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";

const SCOPES = ["--workstream", "--layer", "--module", "--whole"];

export type InspectionPorts = {
  workOrders: OpenSpecAdapterInterface;
  drawingProjection: DrawingProjectionAdapterInterface;
  initialize(): Promise<void>;
  line(): string;
  drawings: GherkinAdapterInterface;
  gauges: GaugeRunAdapterInterface;
  lint: LintAdapterInterface;
  recordedLedger(): RulesLedgerParams | undefined;
  installedLedger(): RulesLedgerParams;
  recordRules(ledger: RulesLedgerParams): void;
  deterministicIds(): Set<string>;
  brokenBy(rules: Set<string>): Promise<Map<string, string[]>>;
  activeChanges(): string[];
  loadProcess(name: string): Promise<FinalInspectionRepositoryInterface>;
  raiseFeedback(name: string, finding: FindingParams): Promise<void>;
  evidenceFile: string;
  hold(root: string): {
    repository: StageHoldRepositoryInterface;
    loadStages(): Promise<StageInspection[]>;
    raise(change: string, findings: string[]): Promise<void>;
  };
};

let wiring: {
  ports: InspectionPorts;
  terminal: Terminal;
  gauges: MakeGaugesUseCase;
  gaugeRun: RunGaugesUseCase;
  inspection: RunQualityControlUseCase;
  drawings: ProjectDrawingsUseCase;
  ruleReview: ReviewRulesUseCase;
};

export function configureInspectionController(ports: InspectionPorts, terminal: Terminal): typeof InspectionController {
  const ruleReview = new ReviewRulesUseCase();
  const gaugesCase = new MakeGaugesUseCase(new DrawingRepositoryImplementation(ports.drawings));
  const gaugeRunCase = new RunGaugesUseCase(new GaugeRunRepositoryImplementation(ports.gauges));
  const inspectionCase = new RunQualityControlUseCase(new InspectionRepositoryImplementation(ports.lint));
  const drawingsCase = new ProjectDrawingsUseCase(new DrawingProjectionRepositoryImplementation(ports.workOrders, ports.drawingProjection));

  wiring = { ports, terminal: terminal, gauges: gaugesCase, gaugeRun: gaugeRunCase, inspection: inspectionCase, drawings: drawingsCase, ruleReview };

  return InspectionController;
}

export class InspectionController extends BaseController {
  static projectDrawings(root: string, ready: (name: string) => Promise<boolean>) {
    return wiring.drawings.execute(root, ready);
  }

  static async generate(args: string[]): Promise<number> {
    await wiring.ports.initialize();

    return (await wiring.gauges.execute(args)).exitStatus;
  }

  static async test(args: string[]): Promise<number> {
    await wiring.ports.initialize();

    return wiring.gaugeRun.execute(args);
  }

  static async check(args: string[]): Promise<number> {
    await wiring.ports.initialize();
    const run = await wiring.inspection.execute(wiring.ports.line(), args);
    if (run.passed() && !args.some((arg) => SCOPES.includes(arg))) wiring.ports.recordRules(wiring.ports.installedLedger());

    return run.passed() ? 0 : run.exitStatus || 1;
  }

  static async rules(args: string[]): Promise<number> {
    await wiring.ports.initialize();

    const changed = await wiring.ruleReview.execute(
      wiring.ports.recordedLedger(), wiring.ports.installedLedger(), wiring.ports.deterministicIds(), wiring.ports.brokenBy,
    );

    if (args.includes("--json")) wiring.terminal.write(JSON.stringify(changed));
    else if (!changed.length) wiring.terminal.write("the rules are the ones the project last passed");
    else for (const { rule, change, files } of changed) wiring.terminal.write(`${change}: ${rule}${files.length ? ` — ${files.join(", ")}` : ""}`);

    return 0;
  }

  static async verify(args: string[]): Promise<number> {
    const [name] = args;
    const known = wiring.ports.activeChanges();

    if (!name || !known.includes(name)) {
      wiring.terminal.warn(`Name the change to verify. Changes: ${known.join(", ") || "none"}`);

      return 2;
    }

    const procedures: NonNullable<InspectionOptions["procedures"]> = {};
    const proved = args.flatMap((arg, i) => arg === "--proved" && args[i + 1] ? [args[i + 1]!] : []);

    for (const [i, arg] of args.entries()) {
      if (arg !== "--procedure") continue;

      const match = /^(.+)=(passed|failed)$/.exec(args[i + 1] ?? "");

      if (!match) {
        wiring.terminal.warn("Say how a procedure went as --procedure <slug>@<environment>=<passed|failed>.");

        return 2;
      }

      procedures[match[1]!] = match[2] === "passed" ? "passed" : "failed";
    }

    const inspect = new InspectSaga({
      loadProcess: wiring.ports.loadProcess,
      inspect: this.inspect.bind(this),
      raise: wiring.ports.raiseFeedback,
    });

    const certificate = await inspect.execute(name, { procedures, proved });
    const passed = certificate.scenarios.filter(({ result }) => result === "passed").length;
    const { review, e2e } = certificate;
    wiring.terminal.write(`${certificate.verdict}: ${name}`);
    wiring.terminal.write(`- scenarios: ${passed} of ${certificate.scenarios.length} matched to a passing test`);
    for (const { spec } of certificate.scenarios.filter(({ vouchedBy }) => vouchedBy)) wiring.terminal.write(`  by the person's word: ${spec}`);
    for (const { result, spec, scenario } of certificate.unproved) wiring.terminal.write(`  ${result}: ${spec} · ${scenario || "no generated test ran"}`);
    wiring.terminal.write(`- checks: ${certificate.failing.length ? `failing in ${certificate.failing.map(({ workstream }) => workstream).join(", ")}` : "every check passes"}`);
    wiring.terminal.write(`- review: ${review.state === "run" ? `run, ${review.warnings.length} warning(s)` : `${review.state} (${review.note})`}`);
    if (e2e?.length) wiring.terminal.write(`- end-to-end: ${e2e.filter(({ result }) => result === "passed").length} of ${e2e.length} passing`);
    for (const { slug, env, treatment, outcome } of certificate.procedures) wiring.terminal.write(`- procedure ${slug} in ${env}: ${treatment}${outcome ? `, ${outcome}` : ""}`);
    wiring.terminal.write(`- evidence: openspec/changes/${name}/${wiring.ports.evidenceFile}`);

    return certificate.verdict === "verified" ? 0 : 1;
  }

  private static inspect(order: string, options: InspectionOptions, repository: FinalInspectionRepositoryInterface) {
    return new InspectWorkOrderUseCase(repository).execute(order, options);
  }

  static async gate(request: CliRequest): Promise<number> {
    const { repository, loadStages, raise } = wiring.ports.hold(this.projectRoot(request));
    const check = new HoldStageUseCase(repository);
    const saga = new HoldStageSaga({ loadStages, check: check.execute.bind(check), raise });
    const hold = await saga.execute(request.args.includes("--helper"));
    for (const reason of hold.reasons) wiring.terminal.warn(reason);

    return hold.held ? 2 : 0;
  }
}
