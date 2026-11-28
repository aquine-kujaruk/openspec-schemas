import type { AuditSource, AuditSpan } from "../../domain/schemas/audit-material.schema.ts";

export interface TypeScriptAdapterInterface {
  outlineSource(source: AuditSource): AuditSpan[];
}
