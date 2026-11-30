import type { AuditSourceParams, AuditSpan } from "../../domain/schemas/audit-material.schema.ts";

export interface TypeScriptAdapterInterface {
  outlineSource(source: AuditSourceParams): AuditSpan[];
}
