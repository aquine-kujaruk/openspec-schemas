import { z } from "zod";

const AuditLocationSchema = z.object({
  file: z.string(),
  row: z.string(),
  verdict: z.enum(["accepted", "rejected"]).default("accepted"),
  title: z.string(),
});

export const AuditFindingSchema = z.union([
  AuditLocationSchema.extend({
    p: z.number().min(0).max(1),
    from: z.number().int().min(1),
    to: z.number().int().min(1),
  }),
  AuditLocationSchema.extend({ p: z.never().optional(), from: z.never().optional(), to: z.never().optional() }),
]);

export type AuditFindingParams = z.input<typeof AuditFindingSchema>;
