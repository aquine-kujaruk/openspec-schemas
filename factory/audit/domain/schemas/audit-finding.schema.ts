import { z } from "zod";

const AuditLocationSchema = z.object({
  file: z.string(),
  row: z.string(),
  verdict: z.enum(["accepted", "rejected"]).default("accepted"),
  title: z.string(),
  checklist: z.array(z.string()).optional(),
});

export const AuditFindingSchema = z.union([
  AuditLocationSchema.extend({
    probability: z.number().min(0).max(1),
    firstLine: z.number().int().min(1),
    lastLine: z.number().int().min(1),
  }),
  AuditLocationSchema.extend({ probability: z.never().optional(), firstLine: z.never().optional(), lastLine: z.never().optional() }),
]);

export type AuditFindingParams = z.input<typeof AuditFindingSchema>;
