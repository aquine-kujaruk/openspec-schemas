import { z } from "zod";

export const ChangeContentsSchema = z.object({
  artifacts: z.array(z.string()),
  records: z.array(z.string()),
});

export type ChangeContentsParams = z.infer<typeof ChangeContentsSchema>;
