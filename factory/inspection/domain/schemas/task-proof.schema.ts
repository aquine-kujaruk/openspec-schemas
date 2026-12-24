import { z } from "zod";

const TaskKindSchema = z.enum(["change", "artifact", "check"]);

export const TaskProofSchema = z.object({
  task: z.string(),
  workstream: z.string().optional(),
  kind: TaskKindSchema,
  paths: z.array(z.string()),
  command: z.string().optional(),
  exit: z.number().nullable().optional(),
  /** The evidence that is missing; absent when the task is proved. */
  missing: z.string().optional(),
});

export type TaskKindParams = z.infer<typeof TaskKindSchema>;
export type TaskProofParams = z.input<typeof TaskProofSchema>;
