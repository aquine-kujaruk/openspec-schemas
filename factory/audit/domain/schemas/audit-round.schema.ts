import { z } from "zod";
import { AuditFileSchema, AuditQuestionSchema, CoreLayoutSchema } from "./audit-material.schema.ts";

const AuditSettingsSchema = z.object({
  commit: z.string().nullable(),
  threshold: z.number(),
  spanLines: z.number(),
  batch: z.object({ files: z.number(), chars: z.number() }),
  layout: CoreLayoutSchema,
  domainFiles: z.array(AuditFileSchema),
  /** The paths the branch changed, when only they are judged. */
  changed: z.array(z.string()).optional(),
});

export type AuditSettingsParams = z.infer<typeof AuditSettingsSchema>;

export const AuditRoundSchema = z.object({
  // A round belongs to the rubric and commit of this pass.
  id: z.string(),
  files: z.array(AuditFileSchema),
  settings: AuditSettingsSchema,
});

export type AuditRoundParams = z.infer<typeof AuditRoundSchema>;

const AuditQuestionBatchSchema = z.object({
  state: z.string(),
  questions: z.array(AuditQuestionSchema),
  locations: z.array(z.string()),
});

export type AuditQuestionBatchParams = z.infer<typeof AuditQuestionBatchSchema>;
