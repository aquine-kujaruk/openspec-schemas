import { z } from "zod";

const AuditRowSchema = z.object({
  id: z.string(),
  title: z.string(),
  question: z.string(),
  folders: z.array(z.string()),
  crossFile: z.boolean(),
  checklist: z.array(z.string()).optional(),
});

export type AuditRowParams = z.infer<typeof AuditRowSchema>;

const LoadedAuditRowSchema = AuditRowSchema.extend({
  verdict: z.enum(["accepted", "rejected"]),
  reason: z.string().optional(),
});

export type LoadedAuditRowParams = z.infer<typeof LoadedAuditRowSchema>;

const AuditSourceSchema = z.object({ path: z.string(), content: z.string() });
export type AuditSourceParams = z.infer<typeof AuditSourceSchema>;
const AuditFileSchema = AuditSourceSchema.extend({ folder: z.string() });
export type AuditFileParams = z.infer<typeof AuditFileSchema>;
export type AuditSpan = { firstLine: number; lastLine: number; label: string; parts: AuditSpan[] };

const AuditQuestionSchema = z.object({
  name: z.string(),
  instructions: z.string(),
  excerpt: z.string(),
});

export type AuditQuestionParams = z.infer<typeof AuditQuestionSchema>;

export type AuditAnswers = Map<string, number>;

const AuditRubricSchema = z.object({ path: z.string(), markdown: z.string() });
export type AuditRubricParams = z.infer<typeof AuditRubricSchema>;

export const AuditPassSchema = z.object({
  rubric: z.string().optional(),
  files: z.record(z.string(), z.object({ hash: z.string(), commit: z.string().nullable() })),
});

export type AuditPassParams = z.infer<typeof AuditPassSchema>;
