import { z } from "zod";

export const RubricRowSchema = z.object({
  id: z.string(),
  title: z.string(),
  question: z.string(),
  folders: z.array(z.string()),
  checklist: z.array(z.string()),
  crossFile: z.boolean(),
  verdict: z.enum(["accepted", "rejected"]),
  reason: z.string().optional(),
});

export type RubricRowParams = z.infer<typeof RubricRowSchema>;
