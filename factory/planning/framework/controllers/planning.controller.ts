import { BaseController } from "../../../shared/framework/router/index.ts";
import { MakeReadingCopiesUseCase } from "../../application/use-cases/make-reading-copies.use-case.ts";
import { RecordFeedbackUseCase } from "../../application/use-cases/record-feedback.use-case.ts";
import { RaiseFeedbackUseCase } from "../../application/use-cases/raise-feedback.use-case.ts";
import { ValidateWorkOrderUseCase } from "../../application/use-cases/validate-work-order.use-case.ts";
import { PlanTextEntity } from "../../domain/entities/plan-text.entity.ts";
import type { Terminal } from "../../../shared/domain/schemas/io.schema.ts";

import { optionValues, sayCommand } from "../../../shared/framework/command.ts";

import { AssessWorkOrderUseCase } from "../../application/use-cases/assess-work-order.use-case.ts";
import type { WorkOrderProcess } from "../../application/repository-interfaces/work-order-assessment.repository-interface.ts";
import { ReadingArtifactRepositoryImplementation } from "../../infrastructure/repository-implementations/reading-artifact.repository-implementation.ts";
import { FeedbackRepositoryImplementation } from "../../infrastructure/repository-implementations/feedback.repository-implementation.ts";
import { WorkOrderValidationRepositoryImplementation } from "../../infrastructure/repository-implementations/work-order-validation.repository-implementation.ts";
import type { ReadingArtifactAdapterInterface } from "../../infrastructure/adapter-interfaces/reading-artifact.adapter-interface.ts";
import type { DecisionJudgeAdapterInterface } from "../../infrastructure/adapter-interfaces/decision-judge.adapter-interface.ts";
import { WorkOrderAssessmentRepositoryImplementation } from "../../infrastructure/repository-implementations/work-order-assessment.repository-implementation.ts";
import type { OpenSpecAdapterInterface, RaisedResponse } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import { NotValidatable } from "../../domain/exceptions/planning.exceptions.ts";
import { ValidateSaga } from "../sagas/validate.saga.ts";

export type PlanningPorts = {
  documents: OpenSpecAdapterInterface;
  reading: ReadingArtifactAdapterInterface;
  decisions: DecisionJudgeAdapterInterface;
  root: string;
  schemaNames(): string[];
  loadProcess(root: string, name: string): Promise<WorkOrderProcess>;
  sources: readonly string[];
  activeChanges(): string[];
  schemaOf(name: string): string | undefined;
  localPath(path: string): string;
  raised(name: string): RaisedResponse[];
};

let wiring: {
  ports: PlanningPorts;
  terminal: Terminal;
  copies: MakeReadingCopiesUseCase;
  record: RecordFeedbackUseCase;
  takeFeedback: RaiseFeedbackUseCase;
  checkPlan: ValidateWorkOrderUseCase;
  validateWorkOrder: ValidateSaga;
};

export function configurePlanningController(ports: PlanningPorts, terminal: Terminal): typeof PlanningController {
  const copiesCase = new MakeReadingCopiesUseCase(new ReadingArtifactRepositoryImplementation(ports.reading));
  const signals = new FeedbackRepositoryImplementation(ports.documents);
  const takeFeedbackCase = new RaiseFeedbackUseCase(signals);
  const recordCase = new RecordFeedbackUseCase(signals);
  const checkPlanCase = new ValidateWorkOrderUseCase(new WorkOrderValidationRepositoryImplementation(ports.documents));
  const assess = new AssessWorkOrderUseCase(new WorkOrderAssessmentRepositoryImplementation(ports.documents, ports.decisions));

  const validateWorkOrderCase = new ValidateSaga({
    processOf: (root, name) => ports.loadProcess(root, assess.processName(root, name, ports.schemaNames())),
    validate: assess.execute.bind(assess),
  });

  wiring = { ports, terminal: terminal, copies: copiesCase, record: recordCase, takeFeedback: takeFeedbackCase, checkPlan: checkPlanCase, validateWorkOrder: validateWorkOrderCase };

  return PlanningController;
}

export class PlanningController extends BaseController {
  static recordFeedback(root: string, name: string, finding: RaisedResponse): void {
    wiring.record.execute(root, name, finding);
  }

  static assess(root: string, name: string) {
    return wiring.validateWorkOrder.execute(root, name);
  }

  static async reading(args: string[]): Promise<number> {
    const local = args.map((arg) => (arg.startsWith("--") ? arg : wiring.ports.localPath(arg)));
    const { status, lines } = await wiring.copies.execute(local);

    return sayCommand(wiring.terminal, status, lines);
  }

  static async feedback(args: string[]): Promise<number> {
    const [name, action] = args;
    const known = wiring.ports.activeChanges();

    if (!name || !known.includes(name)) {
      wiring.terminal.warn(`Name the change the feedback is about. Changes: ${known.join(", ") || "none"}`);

      return 2;
    }

    if (!action) return this.listFeedback(name);

    const options = (flag: string) => optionValues(args, flag);

    if (action === "reviewer-repair") return this.reviewerRepair(options("--scope")[0], options("--rule")[0]);

    const [source] = options("--from");
    const [says] = options("--says");

    if ((action !== "raise" && action !== "take") || !source || !says || !wiring.ports.sources.includes(source)) {
      wiring.terminal.warn(`Say what to do with the feedback: raise or take, with --from (one of: ${wiring.ports.sources.join(", ")}) and --says.`);

      return 2;
    }

    if (action === "raise") {
      this.recordFeedback(wiring.ports.root, name, { source, names: options("--names")[0] ?? name, findings: [says] });
      wiring.terminal.write(`raised: ${source} about ${name}`);

      return 0;
    }

    const [phase] = options("--phase");
    await wiring.takeFeedback.execute(name, { source, says, phase: phase === undefined ? undefined : Number(phase), questions: options("--ask") });
    wiring.terminal.write(`taken in: ${source} about ${name}`);

    return 0;
  }

  static async validate(args: string[]): Promise<number> {
    const [name] = args;

    if (!name) {
      wiring.terminal.warn(`Name the change to validate. Changes: ${wiring.ports.activeChanges().join(", ") || "none"}`);

      return 2;
    }

    let advice: { rule: string; message: string }[] = [];

    const findings = await this.assess(wiring.ports.root, name).then(
      (verdict) => {
        advice = verdict.advice;

        return verdict.findings;
      },
      (failure) => {
        if (failure instanceof NotValidatable) return [{ rule: "not-validatable", message: failure.message }];

        throw failure;
      },
    );

    const verdict = await wiring.checkPlan.execute(name, findings);
    const invalid = verdict.findings.find(({ rule }) => rule === "not-validatable");

    if (invalid) {
      wiring.terminal.warn(invalid.message);

      return 2;
    }

    wiring.terminal.write(`${verdict.ready ? "ready" : "not ready"}: ${name} (${wiring.ports.schemaOf(name)})`);
    for (const { rule, message } of verdict.findings) wiring.terminal.write(`- [${rule}] ${message}`);
    for (const { rule, message } of advice) wiring.terminal.write(`advice: [${rule}] ${message}`);

    return verdict.ready ? 0 : 1;
  }

  private static listFeedback(name: string): number {
    const pending = wiring.ports.raised(name);

    for (const { source, names, findings } of pending)
      wiring.terminal.write(`${source} about ${names}:\n${findings.map((finding) => `  ${finding.split("\n").join("\n  ")}`).join("\n")}`);

    if (!pending.length) wiring.terminal.write("no feedback is waiting to be taken in");

    return 0;
  }

  private static reviewerRepair(scope?: string, rule?: string): number {
    if (!scope || !["approved", "unapproved"].includes(scope) || !rule || !["determinate", "ambiguous"].includes(rule)) {
      wiring.terminal.warn("Usage: factory feedback manage <change> reviewer-repair --scope <approved|unapproved> --rule <determinate|ambiguous>");

      return 2;
    }

    wiring.terminal.write(PlanTextEntity.repairAction(scope === "approved", rule === "determinate"));

    return 0;
  }
}
