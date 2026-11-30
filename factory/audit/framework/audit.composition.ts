import { join } from "node:path";
import { configureAuditController } from "./controllers/audit.controller.ts";
import { AuditFunnelService } from "../domain/services/audit-funnel.service.ts";
import { AuditRubricService } from "../domain/services/audit-rubric.service.ts";
import { AuditAdapter } from "../infrastructure/adapters/audit.adapter.ts";
import { AuditRepositoryImplementation } from "../infrastructure/repository-implementations/audit.repository-implementation.ts";
import { DecisionModelAdapter } from "../../shared/infrastructure/adapters/decision-model.adapter.ts";
import type { EnvironmentAdapter } from "../../shared/infrastructure/adapters/environment.adapter.ts";
import { PROJECT_ROOT, capture, runtime } from "../../shared/infrastructure/adapters/process.adapter.ts";
import { terminal } from "../../shared/infrastructure/adapters/terminal.adapter.ts";
import type { PlantAuditCases, PlantReadExamples, PlantProject } from "../../plant-types.ts";

export function composeAudit(project: PlantProject, environment: EnvironmentAdapter, readExamples: PlantReadExamples, judgementCases: PlantAuditCases) {
  const auditOf = () => {
    const config = project.architecture.review;
    const root = PROJECT_ROOT;
    const key = environment.loadEnv(root, runtime.environment())[config.keyVariable];
    const client = new DecisionModelAdapter({ key: key ?? "", model: config.model, onIssue: (issue) => terminal.warn(`model: ${issue}`) });

    const source = new AuditAdapter(
      (state, questions) => client.ask(state, questions),
      (root) => {
        const result = capture("git", ["rev-parse", "HEAD"], { cwd: root });

        return result.status === 0 ? result.stdout.trim() : null;
      },
    );

    return {
      repository: new AuditRepositoryImplementation(source),
      input: { root, modules: project.config.modules, rubrics: project.RUBRICS, config, key },
    };
  };

  function judgements(layer: string, dir: string) {
    const config = project.config.review;
    const key = environment.loadEnv(PROJECT_ROOT, runtime.environment())[config.keyVariable];
    const client = key ? new DecisionModelAdapter({ key, model: config.model }) : undefined;
    const adapter = new AuditAdapter(async () => new Map(), () => null);

    const rows = new AuditRubricService().loadDocuments(
      adapter.listRubrics(PROJECT_ROOT, project.RUBRICS), adapter.listPackageNames(PROJECT_ROOT),
    );

    return judgementCases({
      layer, dir, model: config.model,
      cases: readExamples(join(dir, layer + ".examples.md")).rubric,
      questions: new Map(rows.filter((row) => row.verdict === "accepted").map((row) => [row.id, AuditFunnelService.questionOf(row)])),
      ask: client && (async (state, question) => {
        const answers = await client.ask(state, [{ name: "violation", instructions: question, excerpt: state }]);

        return answers.get("violation") ?? NaN;
      }),
    });
  }

  configureAuditController({ initialize: () => project.initialize(), records: auditOf }, terminal);

  return { judgements };
}
