import { z } from "zod";

export const FeedbackSchema = z.object({
  from: z.string(),
  names: z.string(),
  says: z.string(),
});

export type FeedbackParams = z.input<typeof FeedbackSchema>;
