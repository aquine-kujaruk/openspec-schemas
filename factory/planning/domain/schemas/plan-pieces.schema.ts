import { z } from "zod";

// A plan as its issues hold it: the front matter, what it says before its first phase, each phase, and what follows the last one.
export const PlanPiecesSchema = z.object({
  front: z.string().optional(),
  head: z.string(),
  phases: z.array(z.string()),
  tail: z.string(),
});

// A link from the plan's own text to another piece: what it reads as and where it leads, from the plan.
const PieceLinkSchema = z.object({ title: z.string(), path: z.string().min(1) });

export type PlanPiecesParams = z.infer<typeof PlanPiecesSchema>;
export type PieceLinkParams = z.infer<typeof PieceLinkSchema>;
