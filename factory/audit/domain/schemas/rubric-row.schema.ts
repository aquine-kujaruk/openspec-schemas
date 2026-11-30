import { z } from "zod";
import { AuditRowSchema } from "./audit-material.schema.ts";

export const RubricRowKind = {
  EntitySchema: "entity-schema",
  Inventory: "inventory",
  Ownership: "ownership",
} as const;

export const RubricRowSchema = AuditRowSchema.omit({ crossFile: true, checklist: true }).extend({
  checklist: AuditRowSchema.shape.checklist.unwrap(),
  crossFile: AuditRowSchema.shape.crossFile,
  kind: z.enum(RubricRowKind).optional(),
  verdict: z.enum(["accepted", "rejected"]),
  reason: z.string().optional(),
});

export type RubricRowParams = z.infer<typeof RubricRowSchema>;
