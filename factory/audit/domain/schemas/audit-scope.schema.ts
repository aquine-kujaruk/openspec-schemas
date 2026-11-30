import { z } from "zod";
import { AuditFileSchema } from "./audit-material.schema.ts";

export const AuditScopeSchema = z.object({
  files: z.array(AuditFileSchema),
  domainFolder: z.string(),
  domainInventory: z.array(AuditFileSchema).optional(),
  fallbackCoreCount: z.number().int().nonnegative(),
  hashes: z.map(z.string(), z.string()),
});

export type AuditScopeParams = z.infer<typeof AuditScopeSchema>;
