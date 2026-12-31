import { BaseController, type CliRequest } from "../../../shared/framework/router/index.ts";
import type { ControllerResult } from "../../../shared/framework/router/controller-result.ts";
import type { Workstream } from "../../../shared/domain/schemas/line-types.schema.ts";
import type { ReviewParams } from "../../../shared/domain/schemas/review.schema.ts";
import { DomainException } from "../../../shared/domain/exceptions/domain.exceptions.ts";
import type { PlantChangedPaths } from "../../../plant-types.ts";
import { DecisionModelAdapter } from "../../../shared/infrastructure/adapters/decision-model.adapter.ts";
import { EnvironmentAdapter } from "../../../shared/infrastructure/adapters/environment.adapter.ts";
import { ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { AuditUseCase, type AuditInputParams, type AuditResultParams } from "../../application/use-cases/audit.use-case.ts";
import { AuditAdapter } from "../../infrastructure/adapters/audit.adapter.ts";
import { AuditRepositoryImplementation } from "../../infrastructure/repository-implementations/audit.repository-implementation.ts";

const runtime = new ProcessAdapter();
const { capture } = runtime;

type Project = {
  initialize(): Promise<void>;
  architecture: { review: ReviewParams; workstreams: Workstream[] };
  config: { modules: string };
  RUBRICS: string[];
};

export class AuditController extends BaseController {
  static async review({ args, workingDirectory: root }: CliRequest): Promise<ControllerResult<AuditResultParams>> {
    const reach = await this.reachOf(root, args);
    if ("failure" in reach) return reach;

    await this.initialize();

    const warnings: string[] = [];
    const { repository, input } = this.records(root, warnings);
    const report = await new AuditUseCase(repository).execute({ ...input, ...reach });

    if ("issue" in report) {
      return { data: report, warnings, failure: { kind: report.code === 2 ? "invalid" : "broken", message: report.issue } };
    }

    const lines = report.findings.map((finding) => finding.format());

    if (report.code === 0) {
      const { counts, ledger, rubric, skippedRows, full, changed } = report;
      lines.push(...ledger.generateSummary(report.findings.length, counts.judged, counts.selected, rubric, skippedRows, { full, changed }));

      return { data: report, lines, warnings };
    }

    if (report.counts) {
      lines.push(`${report.findings.length} partial warnings; ${report.counts.judged} of ${report.counts.selected} distinct core files submitted`);
    }

    lines.push(...report.incomplete.map((reason) => `incomplete: ${reason}`));

    return { data: report, lines, warnings, failure: { kind: "broken", message: "" } };
  }

  /** Which files are judged: every one, the ones the branch changed, or the ones touched since the last pass. */
  private static async reachOf(root: string, args: string[]): Promise<Pick<AuditInputParams, "full" | "changed"> | { failure: NonNullable<ControllerResult["failure"]> }> {
    const full = args.includes("--full");
    if (!args.includes("--changed")) return { full };
    if (full) return { failure: { kind: "invalid", message: "Choose one: --full judges every core file, --changed only the ones the branch changed." } };

    try {
      return { changed: await this.plant<PlantChangedPaths>("changedPaths")(root) };
    } catch (cause) {
      if (cause instanceof DomainException) return { failure: { kind: "invalid", message: cause.message } };

      throw cause;
    }
  }

  private static initialize(): Promise<void> {
    return this.plant<Project>("project").initialize();
  }

  private static records(root: string, warnings: string[]): { repository: AuditRepositoryImplementation; input: AuditInputParams } {
    const project = this.plant<Project>("project");
    const config = project.architecture.review;
    const environment = new EnvironmentAdapter().loadEnv(root, runtime.environment());
    const key = environment[config.keyVariable];

    const client = new DecisionModelAdapter({
      key: key ?? "", model: config.model, endpoint: environment.FACTORY_DECISIONS_ENDPOINT || config.endpoint,
      onIssue: (issue) => warnings.push(`model: ${issue}`),
    });

    const source = new AuditAdapter(
      (state, questions) => client.ask(state, questions),
      (root) => {
        const result = capture("git", ["rev-parse", "HEAD"], { cwd: root });

        return result.status === 0 ? result.stdout.trim() : null;
      },
      () => ({ modules: project.config.modules, workstreams: project.architecture.workstreams }),
    );

    return {
      repository: new AuditRepositoryImplementation(source),
      input: { root, modules: project.config.modules, rubrics: project.RUBRICS, config, key },
    };
  }
}
