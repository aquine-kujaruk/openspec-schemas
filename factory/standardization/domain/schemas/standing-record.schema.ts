import { z } from "zod";

export const StandingRecordSchema = z.object({
  // Standing decisions and procedures retain their slug until they are renamed.
  slug: z.string().min(1),
  text: z.string().min(1),
});

export type StandingRecordParams = z.input<typeof StandingRecordSchema>;
