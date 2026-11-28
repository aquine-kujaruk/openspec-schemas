import type { Judge } from "../../application/repository-interfaces/work-order-assessment.repository-interface.ts";
import type { JudgementRequest } from "../../domain/schemas/work-order-assessment.schema.ts";

export type { JudgementRequest };

export interface DecisionJudgeAdapterInterface {
  judgeOf(root: string, product?: string): Promise<Judge | null>;
  recorded(root: string, name: string, model: string, request: JudgementRequest): number | undefined;
  record(root: string, name: string, model: string, request: JudgementRequest, probability: number): void;
}
