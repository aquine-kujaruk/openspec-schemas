import { z } from "zod";

export const WorkCenterSchema = z.object({
  line: z.string().optional(),
  workstream: z.string(),
});

export type WorkCenterParams = z.infer<typeof WorkCenterSchema>;
