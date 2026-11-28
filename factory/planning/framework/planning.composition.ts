import { configurePlanningController } from "./controllers/planning.controller.ts";
import { ReadingArtifactAdapter } from "../infrastructure/adapters/reading-artifact.adapter.ts";
import { DecisionJudgeAdapter } from "../infrastructure/adapters/decision-judge.adapter.ts";
import { DEFAULTS as REVIEW_DEFAULTS } from "../../shared/domain/schemas/review.schema.ts";
import type { OpenSpecAdapterInterface } from "../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import { SOURCES } from "../../shared/infrastructure/adapters/openspec.adapter.ts";
import type { EnvironmentAdapter } from "../../shared/infrastructure/adapters/environment.adapter.ts";
import { PROJECT_ROOT as root, runtime } from "../../shared/infrastructure/adapters/process.adapter.ts";
import { terminal } from "../../shared/infrastructure/adapters/terminal.adapter.ts";
import type { PlantEngineering } from "../../plant-types.ts";
import { isAbsolute, relative, resolve } from "node:path";

export function composePlanning(records: OpenSpecAdapterInterface, { products, schema }: PlantEngineering, environment: EnvironmentAdapter) {
  return configurePlanningController({
    documents: records,
    reading: new ReadingArtifactAdapter(root, async () => (await products.readProjectConfig(root))?.language),
    decisions: new DecisionJudgeAdapter({
      reviewOf: async (project, product) => {
        try {
          return (await products.productOf(project, product)).config.review;
        } catch {
          return { ...REVIEW_DEFAULTS, ...(await products.readProjectConfig(project))?.review };
        }
      },
      environment: (project) => environment.loadEnv(project, runtime.environment()),
    }),
    root,
    schemaNames: schema.schemaNames,
    async loadProcess(project, name) {
      const [{ definition, validator }, config] = await Promise.all([schema.loadSchema(name), products.readProjectConfig(project)]);

      return { validator, workstreams: definition.workstreams, spike: definition.spike?.workstream, products: config?.products ?? {} };
    },
    sources: SOURCES,
    activeChanges: () => records.activeChanges(root),
    schemaOf: (name) => records.readChange(root, name)?.schema,
    localPath: (arg) => {
      const path = relative(root, resolve(root, arg));

      return isAbsolute(path) || path.startsWith("..") ? arg : path;
    },
    raised: (name) => records.raised(root, name),
  }, terminal);
}
