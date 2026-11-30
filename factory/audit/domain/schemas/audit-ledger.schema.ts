import { z } from "zod";
import { AuditPassSchema } from "./audit-material.schema.ts";

export const AuditLedgerSchema = z.object({
  // The plant root identifies the single audit ledger for that plant.
  root: z.string().min(1),
  pass: AuditPassSchema,
});

export type AuditLedgerParams = z.input<typeof AuditLedgerSchema>;
