import { z } from "zod";

export const WorkOrderRecordSchema = z.object({
  name: z.string(),
  process: z.string(),
  line: z.string().optional(),
  plan: z.string(),
  revisions: z.array(z.object({ drawing: z.string(), document: z.string() })),
  feedback: z.array(z.object({ from: z.string(), names: z.string(), says: z.string() })),
});

export type WorkOrderRecordParams = z.infer<typeof WorkOrderRecordSchema>;
