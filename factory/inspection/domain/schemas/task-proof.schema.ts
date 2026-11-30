import { z } from "zod";

export const TaskProofSchema = z.object({
  task: z.string(),
  workstream: z.string().optional(),
  paths: z.array(z.string()),
  unchanged: z.array(z.string()),
});

export type TaskProofParams = z.input<typeof TaskProofSchema>;
