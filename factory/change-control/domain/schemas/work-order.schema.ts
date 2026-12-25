import { z } from "zod";

export const WorkOrderSchema = z.object({
  // The work order name is its identity across a release and its stages.
  name: z.string().min(1),
  process: z.string().min(1),
  builds: z.boolean(),
  lines: z.array(z.string()).default([]),
});

export type WorkOrderParams = z.input<typeof WorkOrderSchema>;
