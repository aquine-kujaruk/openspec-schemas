import { z } from "zod";

export const DecisionResponseSchema = z.object({ answers: z.record(z.string(), z.unknown()) });

export const NoulAnswerResponseSchema = z.object({ type: z.literal("noul"), noul: z.number().min(0).max(1) });

export type DecisionQuestion = { name: string; instructions: string; excerpt?: string };
export type DecisionAnswersResponse = Map<string, number>;

export interface DecisionModelAdapterInterface {
  ask(state: string, questions: DecisionQuestion[]): Promise<DecisionAnswersResponse>;
}
