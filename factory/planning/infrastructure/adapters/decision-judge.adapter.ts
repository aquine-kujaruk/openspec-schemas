import { EnvironmentAdapter } from "../../../shared/infrastructure/adapters/environment.adapter.ts";
import { runtime } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { createHash } from "node:crypto";
import { fileSystem } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { join } from "node:path";
import { z } from "zod";
import type { Judge } from "../../application/repository-interfaces/work-order-assessment.repository-interface.ts";
import type { JudgementRequestParams } from "../adapter-interfaces/decision-judge.adapter-interface.ts";
import type { DecisionJudgeAdapterInterface } from "../adapter-interfaces/decision-judge.adapter-interface.ts";
import { DECISIONS_ENDPOINT, DecisionModelAdapter } from "../../../shared/infrastructure/adapters/decision-model.adapter.ts";
import { CHANGES } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import { JudgementUnanswered } from "../../domain/exceptions/planning.exceptions.ts";

const { existsSync, readFileSync, writeFileSync } = fileSystem;

const JUDGEMENTS = "judgements.json";
const QUESTION = "basis-holds";

const RecordSchema = z.array(
  z.object({ block: z.string(), model: z.string(), fingerprint: z.string(), probability: z.number() }),
);

type Settings = {
  reviewOf(root: string, product?: string): Promise<{ keyVariable: string; model: string }>;
  environment(root: string): Record<string, string | undefined>;
};

type ReviewConfig = { keyVariable: string; model: string };

type ProjectSettings = {
  productOf(root: string, product?: string): Promise<{ config: { review: ReviewConfig } }>;
  readProjectConfig(root: string): Promise<{ review?: Partial<ReviewConfig> } | undefined>;
};

export class DecisionJudgeAdapter implements DecisionJudgeAdapterInterface {
  private readonly settings: Settings;

  constructor(settings: Settings) {
    this.settings = settings;
  }

  static forProject(project: ProjectSettings, defaults: ReviewConfig): DecisionJudgeAdapter {
    const environment = new EnvironmentAdapter();

    return new DecisionJudgeAdapter({
      async reviewOf(root, product) {
        try {
          return (await project.productOf(root, product)).config.review;
        } catch {
          return { ...defaults, ...(await project.readProjectConfig(root))?.review };
        }
      },
      environment: (root) => environment.loadEnv(root, runtime.environment()),
    });
  }

  async judgeOf(root: string, product?: string): Promise<Judge | null> {
    let review: { keyVariable: string; model: string };

    try {
      review = await this.settings.reviewOf(root, product);
    } catch {
      return null;
    }

    const env = this.settings.environment(root);
    const key = env[review.keyVariable];
    if (!key) return null;

    const client = new DecisionModelAdapter({
      key,
      model: review.model,
      endpoint: env.FACTORY_DECISIONS_ENDPOINT || DECISIONS_ENDPOINT,
      timeoutMs: 30_000,
    });

    return {
      model: review.model,
      async ask(request) {
        const answers = await client.ask(request.state, [{ name: QUESTION, instructions: request.instructions }]);
        const probability = answers.get(QUESTION);

        if (probability === undefined)
          throw new JudgementUnanswered("decision model: no answer to the basis question", { cause: answers });

        return probability;
      },
    };
  }

  recorded(root: string, name: string, model: string, request: JudgementRequestParams) {
    const fingerprint = this.fingerprint(request);

    return this.read(root, name).find((record) => record.block === request.block && record.model === model && record.fingerprint === fingerprint)
      ?.probability;
  }

  record(root: string, name: string, model: string, request: JudgementRequestParams, probability: number) {
    const fingerprint = this.fingerprint(request);
    const kept = this.read(root, name).filter((record) => !(record.block === request.block && record.model === model));
    kept.push({ block: request.block, model, fingerprint, probability });
    writeFileSync(this.file(root, name), `${JSON.stringify(kept, null, 2)}\n`);
  }

  private file(root: string, name: string) {
    return join(root, CHANGES, name, JUDGEMENTS);
  }

  private read(root: string, name: string) {
    const file = this.file(root, name);
    if (!existsSync(file)) return [];
    const parsed = RecordSchema.safeParse(JSON.parse(readFileSync(file, "utf8")));

    return parsed.success ? parsed.data : [];
  }

  private fingerprint(request: JudgementRequestParams) {
    return createHash("sha256").update(`${request.instructions}\n${request.state}`).digest("hex");
  }
}
