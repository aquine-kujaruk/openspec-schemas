import { z } from "zod";

export const DecisionResponseSchema = z.object({ answers: z.array(z.unknown()) });

export const PredicateAnswerResponseSchema = z.object({
  name: z.string(),
  type: z.string().optional(),
  probability: z.number().min(0).max(1).optional().catch(undefined),
});

export type DecisionQuestion = { name: string; instructions: string; excerpt?: string };
export type DecisionAnswersResponse = Map<string, number>;

export interface DecisionModelAdapterInterface {
  ask(state: string, questions: DecisionQuestion[]): Promise<DecisionAnswersResponse>;
}
