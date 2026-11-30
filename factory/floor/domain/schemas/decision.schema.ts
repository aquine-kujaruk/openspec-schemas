import { z } from "zod";
export const DecidedBySchema = z.enum(["person", "agent"]);
export type DecidedByParams = z.infer<typeof DecidedBySchema>;

export const DecisionSchema = z.object({
  text: z.string().min(1),
  decidedBy: DecidedBySchema,
});

export type DecisionParams = z.input<typeof DecisionSchema>;
