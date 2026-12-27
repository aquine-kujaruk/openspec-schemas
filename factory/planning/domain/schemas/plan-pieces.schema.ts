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

// A piece as a person reads it: its file, beside the others', and its text.
const PieceSchema = z.object({ path: z.string().min(1), text: z.string() });

export const PieceLinksSchema = z.object({ plan: PieceSchema, phases: z.array(PieceSchema) });

export type PlanPiecesParams = z.infer<typeof PlanPiecesSchema>;
export type PieceLinkParams = z.infer<typeof PieceLinkSchema>;
export type PieceParams = z.infer<typeof PieceSchema>;
export type PieceLinksParams = z.infer<typeof PieceLinksSchema>;
