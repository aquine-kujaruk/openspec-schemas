import { z } from "zod";

export const PlanTextSchema = z.object({
  change: z.string().min(1),
  text: z.string(),
});

const PlanFeedbackSchema = z.object({
  source: z.string(),
  says: z.string(),
  phase: z.number().int().optional(),
  questions: z.array(z.string()).optional(),
  /** What verification found standing: each becomes a task of the phase. */
  findings: z.array(z.object({ finding: z.string(), file: z.string() })).optional(),
  /** The phase named and the ones that wait for it. */
  reopens: z.array(z.number().int()).optional(),
});

export type PlanTextParams = z.infer<typeof PlanTextSchema>;
export type PlanFeedbackParams = z.infer<typeof PlanFeedbackSchema>;

export type PendingFeedback = { source: string; names: string; findings: string[] };
