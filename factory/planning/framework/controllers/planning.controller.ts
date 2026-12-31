import { DEFAULTS as REVIEW_DEFAULTS } from "../../../shared/domain/schemas/review.schema.ts";
import { BaseController, type CliRequest } from "../../../shared/framework/router/index.ts";
import { MakeReadingCopiesUseCase } from "../../application/use-cases/make-reading-copies.use-case.ts";
import { RecordFeedbackUseCase } from "../../application/use-cases/record-feedback.use-case.ts";
import { RaiseFeedbackUseCase } from "../../application/use-cases/raise-feedback.use-case.ts";
import { ValidateWorkOrderUseCase } from "../../application/use-cases/validate-work-order.use-case.ts";
import { PlanTextEntity } from "../../domain/entities/plan-text.entity.ts";
import type { ControllerResult } from "../../../shared/framework/router/controller-result.ts";
import { isAbsolute, relative, resolve } from "node:path";
import type { PlantEngineering, PlantProducts, PlantRouteOf } from "../../../plant-types.ts";
import { OpenSpecAdapter, SOURCES } from "../../../shared/infrastructure/adapters/openspec.adapter.ts";
import { ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";

import { optionValues } from "../../../shared/framework/command.ts";

import { AssessWorkOrderUseCase } from "../../application/use-cases/assess-work-order.use-case.ts";
import type { WorkOrderProcess } from "../../application/repository-interfaces/work-order-assessment.repository-interface.ts";
import { ReadingArtifactRepositoryImplementation } from "../../infrastructure/repository-implementations/reading-artifact.repository-implementation.ts";
import { FeedbackRepositoryImplementation } from "../../infrastructure/repository-implementations/feedback.repository-implementation.ts";
import { WorkOrderValidationRepositoryImplementation } from "../../infrastructure/repository-implementations/work-order-validation.repository-implementation.ts";
import { ReadingArtifactAdapter } from "../../infrastructure/adapters/reading-artifact.adapter.ts";
import { DecisionJudgeAdapter } from "../../infrastructure/adapters/decision-judge.adapter.ts";
import { WorkOrderAssessmentRepositoryImplementation } from "../../infrastructure/repository-implementations/work-order-assessment.repository-implementation.ts";
import type { RaisedResponse } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import { NotValidatable, PhaseUnknown } from "../../domain/exceptions/planning.exceptions.ts";
import { ValidateSaga } from "../sagas/validate.saga.ts";
import { DomainException } from "../../../shared/domain/exceptions/domain.exceptions.ts";
import { FetchArtifactsUseCase } from "../../application/use-cases/fetch-artifacts.use-case.ts";
import { TakeWorkOrderUseCase } from "../../application/use-cases/take-work-order.use-case.ts";
import { PublishArtifactsUseCase } from "../../application/use-cases/publish-artifacts.use-case.ts";
import { PublishMergedArtifactsUseCase } from "../../application/use-cases/publish-merged-artifacts.use-case.ts";
import { PublishArchivedArtifactsUseCase } from "../../application/use-cases/publish-archived-artifacts.use-case.ts";
import { MoveArchivedArtifactsUseCase } from "../../application/use-cases/move-archived-artifacts.use-case.ts";
import { LinkedPlanAdapter } from "../../infrastructure/adapters/linked-plan.adapter.ts";
import { GithubIssuesAdapter } from "../../infrastructure/adapters/github-issues.adapter.ts";
import { PlanIssuesRepositoryImplementation } from "../../infrastructure/repository-implementations/plan-issues.repository-implementation.ts";

import type { VerdictParams } from "../../domain/schemas/work-order-assessment.schema.ts";

const runtime = new ProcessAdapter();

const IN_THE_FOLDER = "the artifacts of this project live in openspec/changes/: nothing is read from or written to GitHub";

/** A finding of verification and the file it names. */
const FINDING = /^(?<finding>[^@\s]+)@(?<file>\S.*)$/;

/** The issues an archived change was written to, and the address of its plan. */
type ArchivedPublication = { issues: number[]; url: string };

export class PlanningController extends BaseController {
  static async publish(request: CliRequest): Promise<ControllerResult> {
    if (request.args.includes("--merged")) return this.publishMerged(request);

    return this.publishing(request, (plans, name) => new PublishArtifactsUseCase(plans).execute(name));
  }

  static async publishMerged(request: CliRequest): Promise<ControllerResult> {
    return this.publishing(request, (plans, name) => new PublishMergedArtifactsUseCase(plans).execute(name));
  }

  /** Publishes the change named first, being archived under the name given second; its data is null in a folder project. */
  static async publishArchived(request: CliRequest): Promise<ControllerResult<ArchivedPublication | null>> {
    return this.archiving(request, (plans, name, origin) => new PublishArchivedArtifactsUseCase(plans).execute(name, origin));
  }

  /** The same for a change that is already in the archive of the folder. */
  static async moveArchived(request: CliRequest): Promise<ControllerResult<ArchivedPublication | null>> {
    return this.archiving(request, (plans, name, origin) => new MoveArchivedArtifactsUseCase(plans).execute(name, origin));
  }

  static async fetch(request: CliRequest): Promise<ControllerResult> {
    const { args: [reference], workingDirectory: root } = request;
    if (!reference) return { failure: { kind: "invalid", message: "Name the change or the number of its issue." } };

    return this.inGithub(root, async (plans) => {
      const data = await new FetchArtifactsUseCase(plans).execute(reference);

      if (data.incoming) {
        const { pieces, folder } = data.incoming;
        const updated = data.updated.length ? ` Updated: ${data.updated.join(", ")}.` : "";

        return { data, failure: { kind: "broken", message: `${pieces.join(", ")} of ${reference} changed in GitHub and here: what is here stays as it is and the version in GitHub is in ${folder}.${updated} Merge it and run \`pnpm exec factory artifact publish <change> --merged\`.` } };
      }

      const lines = data.files.length
        ? [`fetched #${data.plan}:`, ...data.files.map((file) => `- ${file}`)]
        : [`#${data.plan} has nothing new: what this checkout wrote is kept`];

      return { data, lines };
    });
  }

  static async take(request: CliRequest): Promise<ControllerResult> {
    const { args: [change], workingDirectory: root } = request;

    return this.inGithub(root, async (plans, github) => {
      const data = await new TakeWorkOrderUseCase(plans).execute(change);

      return data.taken === null
        ? { data, failure: { kind: "broken", message: `nothing taken: ${data.reason}` } }
        : { data, lines: [`taken: ${data.taken}, the plan ${await github.issueUrl(data.plan)}`, `build it on the branch ${data.taken}, in a worktree of its own`] };
    });
  }

  static recordFeedback(request: CliRequest): ControllerResult {
    const [name] = request.args;
    const { source, names, findings } = request.input;

    if (!name || typeof source !== "string" || typeof names !== "string" || !Array.isArray(findings) ||
        !findings.every((finding): finding is string => typeof finding === "string")) {
      return { failure: { kind: "invalid", message: "Name the change and supply the feedback source, subject and findings." } };
    }

    new RecordFeedbackUseCase(this.signals(request.workingDirectory)).execute(request.workingDirectory, name, { source, names, findings });

    return { lines: [`raised: ${source} about ${name}`] };
  }

  static async assess(request: CliRequest): Promise<ControllerResult<VerdictParams>> {
    const root = request.workingDirectory;
    const [name] = request.args;
    if (!name) return { failure: { kind: "invalid", message: "Name the change to assess." } };
    const assess = new AssessWorkOrderUseCase(new WorkOrderAssessmentRepositoryImplementation(this.documents(root), this.decisions(), LinkedPlanAdapter.forProject(this.plant<PlantProducts>("products"))));

    const validation = new ValidateSaga({
      processOf: (root, name) => this.loadProcess(root, assess.processName(root, name, this.schemaNames()), name),
      validate: assess.execute.bind(assess),
    });

    return { data: await validation.execute(root, name) };
  }

  static async reading(request: CliRequest): Promise<ControllerResult> {
    const root = request.workingDirectory;
    const local = request.args.map((arg) => arg.startsWith("--") ? arg : this.localPath(root, arg));
    const copies = new MakeReadingCopiesUseCase(new ReadingArtifactRepositoryImplementation(this.readingAdapter(root)));
    const data = await copies.execute(local);

    return data.status === 0
      ? { data, lines: data.lines }
      : { data, failure: { kind: data.status === 2 ? "invalid" : "broken", message: data.lines.join("\n") } };
  }

  static async feedback(request: CliRequest): Promise<ControllerResult> {
    const { args, workingDirectory: root } = request;
    const [requested, action] = args;
    const order = this.activeOrder(root, requested, "Name the change the feedback is about.");
    if ("failure" in order) return order;
    const { name } = order;

    if (!action) return this.listFeedback(request);
    if (action === "reviewer-repair") return this.reviewerRepair(request);

    const options = (flag: string) => optionValues(args, flag);
    const [source] = options("--from");
    const [says] = options("--says");

    if ((action !== "raise" && action !== "take") || !source || !says || !SOURCES.some((allowed) => source === allowed)) {
      return { failure: { kind: "invalid", message: `Say what to do with the feedback: raise or take, with --from (one of: ${SOURCES.join(", ")}) and --says.` } };
    }

    if (action === "raise") {
      return this.recordFeedback({ ...request, input: { source, names: options("--names")[0] ?? name, findings: [says] } });
    }

    const [phase] = options("--phase");
    const findings = options("--finding").map((given) => FINDING.exec(given)?.groups);

    if (args.includes("--finding") && (!findings.length || findings.includes(undefined) || phase === undefined)) {
      return { failure: { kind: "invalid", message: "Give each finding with its file, --finding <finding>@<file>, and the phase that owns those files with --phase <number>: each one becomes a task of that phase." } };
    }

    const feedback = new RaiseFeedbackUseCase(this.signals(root));

    return this.answered("invalid", PhaseUnknown, async () => {
      await feedback.execute(name, {
        source, says, phase: args.includes("--phase") ? Number(phase) : undefined, questions: options("--ask"),
        findings: findings.flatMap((given) => given ? [{ finding: given.finding!, file: given.file! }] : []),
      });

      return { lines: [`taken in: ${source} about ${name}`] };
    });
  }

  static async validate(request: CliRequest): Promise<ControllerResult> {
    const root = request.workingDirectory;
    const [name] = request.args;

    if (!name) {
      return { failure: { kind: "invalid", message: `Name the change to validate. Changes: ${this.activeChanges(root).join(", ") || "none"}` } };
    }

    const assessed = await this.assess(request).then(
      ({ data }) => ({ findings: data?.findings ?? [], advice: data?.advice ?? [] }),
      (failure) => {
        if (failure instanceof NotValidatable) return { findings: [{ rule: "not-validatable", message: failure.message }], advice: [] };

        throw failure;
      },
    );

    const check = new ValidateWorkOrderUseCase(new WorkOrderValidationRepositoryImplementation(this.documents(root)));
    const data = await check.execute(name, assessed.findings);
    const invalid = data.findings.find(({ rule }) => rule === "not-validatable");
    if (invalid) return { data, failure: { kind: "invalid", message: invalid.message } };

    const lines = [
      `${data.ready ? "ready" : "not ready"}: ${name} (${this.schemaOf(root, name)})`,
      ...data.findings.map(({ rule, message }) => `- [${rule}] ${message}`),
      ...assessed.advice.map(({ rule, message }) => `advice: [${rule}] ${message}`),
    ];

    return data.ready ? { data, lines } : { data, lines, failure: { kind: "broken", message: "" } };
  }

  private static listFeedback(request: CliRequest): ControllerResult<RaisedResponse[]> {
    const [name] = request.args;
    const data = this.raised(request.workingDirectory, name!);

    const lines = data.map(({ source, names, findings }) =>
      `${source} about ${names}:\n${findings.map((finding) => `  ${finding.split("\n").join("\n  ")}`).join("\n")}`,
    );

    return { data, lines: lines.length ? lines : ["no feedback is waiting to be taken in"] };
  }

  private static reviewerRepair(request: CliRequest): ControllerResult<string> {
    const [scope] = optionValues(request.args, "--scope");
    const [rule] = optionValues(request.args, "--rule");

    if ((scope !== "approved" && scope !== "unapproved") || (rule !== "determinate" && rule !== "ambiguous")) {
      return { failure: { kind: "invalid", message: "Usage: factory feedback manage <change> reviewer-repair --scope <approved|unapproved> --rule <determinate|ambiguous>" } };
    }

    const data = PlanTextEntity.repairAction(scope === "approved", rule === "determinate");

    return { data, lines: [data] };
  }

  private static publishing(
    { args, workingDirectory: root }: CliRequest,
    operation: (plans: PlanIssuesRepositoryImplementation, name: string) => Promise<{ plan: number; written: number[]; closed: number[]; left: number[]; missing: string[] }>,
  ): Promise<ControllerResult> | ControllerResult {
    const order = this.activeOrder(root, args.find((arg) => !arg.startsWith("--")), "Name the change to publish.");
    if ("failure" in order) return order;

    return this.inGithub(root, async (plans, github) => {
      const data = await operation(plans, order.name);
      const numbers = (list: number[]) => list.map((number) => `#${number}`).join(", ") || "none";

      const lines = [`published: ${order.name} as ${await github.issueUrl(data.plan)}`, `written: ${numbers(data.written)}; closed: ${numbers(data.closed)}`];
      if (data.left.length) lines.push(`left as GitHub holds them: ${numbers(data.left)} changed only there; \`pnpm exec factory artifact fetch ${order.name}\` brings them`);
      if (data.missing.length) lines.push(`not in GitHub, so named without a link: ${data.missing.join(", ")}; commit and push them, then publish again`);

      return { data, lines };
    });
  }

  /** A refusal goes on as it is: the archive that asked decides what it leaves behind. */
  private static async archiving(
    { args: [name, origin], workingDirectory: root }: CliRequest,
    operation: (plans: PlanIssuesRepositoryImplementation, name: string, origin: string) => Promise<{ plan: number; issues: number[] }>,
  ): Promise<ControllerResult<ArchivedPublication | null>> {
    if (!name || !origin) return { failure: { kind: "invalid", message: "Name the change and the name it is archived under." } };

    const github = await this.issuesOf(root);
    if (!github) return { data: null };

    const { plan, issues } = await operation(new PlanIssuesRepositoryImplementation(this.documents(root), github), name, origin);

    return { data: { issues, url: await github.issueUrl(plan) } };
  }

  /** The issues of the project; null when its open changes live in the folder. */
  private static async issuesOf(root: string): Promise<GithubIssuesAdapter | null> {
    const artifacts = (await this.plant<PlantProducts>("products").readProjectConfig(root))?.artifacts;

    return artifacts?.place === "github" ? new GithubIssuesAdapter(root, artifacts.repository) : null;
  }

  /** Runs the operation on the issues of the project; one whose open changes live in the folder only hears so. */
  private static async inGithub(
    root: string, operation: (plans: PlanIssuesRepositoryImplementation, github: GithubIssuesAdapter) => Promise<ControllerResult>,
  ): Promise<ControllerResult> {
    const github = await this.issuesOf(root);
    if (!github) return { lines: [IN_THE_FOLDER] };

    return this.answered("broken", DomainException, () => operation(new PlanIssuesRepositoryImplementation(this.documents(root), github), github));
  }

  private static documents(root: string): OpenSpecAdapter {
    return new OpenSpecAdapter(root);
  }

  private static signals(root: string): FeedbackRepositoryImplementation {
    return new FeedbackRepositoryImplementation(this.documents(root), {
      routeOf: async (name) => await this.plant<PlantRouteOf>("routeOf")(root, name) ?? undefined,
    });
  }

  private static readingAdapter(root: string): ReadingArtifactAdapter {
    const products = this.plant<PlantProducts>("products");

    return new ReadingArtifactAdapter(root, async () => (await products.readProjectConfig(root))?.language);
  }

  private static decisions(): DecisionJudgeAdapter {
    return DecisionJudgeAdapter.forProject(this.plant<PlantProducts>("products"), REVIEW_DEFAULTS);
  }

  private static schemaNames(): string[] {
    return this.plant<PlantEngineering["schema"]>("schema").schemaNames();
  }

  private static loadProcess(root: string, process: string, name: string): Promise<WorkOrderProcess> {
    return this.plant<PlantEngineering["loadValidationProcess"]>("loadValidationProcess")(root, process, this.documents(root).readChange(root, name)?.products);
  }

  private static schemaOf(root: string, name: string): string | undefined {
    return this.documents(root).readChange(root, name)?.schema;
  }

  private static localPath(root: string, arg: string): string {
    const path = relative(root, resolve(root, arg));

    return isAbsolute(path) || path.startsWith("..") ? arg : path;
  }

  private static raised(root: string, name: string): RaisedResponse[] {
    return this.documents(root).raised(root, name);
  }
}
