import { z } from "zod";

export const WorkOrderRecordSchema = z.object({
  name: z.string(),
  process: z.string(),
  lines: z.array(z.string()).default([]),
  plan: z.string(),
  revisions: z.array(z.object({ drawing: z.string(), document: z.string() })),
  feedback: z.array(z.object({ from: z.string(), names: z.string(), says: z.string() })),
});

export type WorkOrderRecordParams = z.infer<typeof WorkOrderRecordSchema>;
