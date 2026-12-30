import { z } from "zod";
import type { Judge, LackingJudge } from "../../application/repository-interfaces/work-order-assessment.repository-interface.ts";
import type { JudgementRequestParams } from "../../domain/schemas/work-order-assessment.schema.ts";

export type { JudgementRequestParams };

export interface DecisionJudgeAdapterInterface {
  judgeOf(root: string, product?: string): Promise<Judge | LackingJudge>;
  recorded(root: string, name: string, model: string, request: JudgementRequestParams): number | undefined;
  record(root: string, name: string, model: string, request: JudgementRequestParams, probability: number): void;
}

export const JudgementCacheResponseSchema = z.array(
  z.object({ block: z.string(), model: z.string(), fingerprint: z.string(), probability: z.number() }),
);
