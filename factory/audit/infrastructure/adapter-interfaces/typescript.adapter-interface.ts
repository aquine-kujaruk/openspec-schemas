import { z } from "zod";
import type { Node } from "typescript";
import type { AuditSourceParams, AuditSpan } from "../../domain/schemas/audit-material.schema.ts";

export interface TypeScriptAdapterInterface {
  outlineSource(source: AuditSourceParams): AuditSpan[];
}

const AstNodeResponseSchema = z.custom<Node>((value) =>
  typeof value === "object" && value !== null && "kind" in value && z.number().safeParse(value.kind).success,
);

export const AstNameResponseSchema = z.object({ name: AstNodeResponseSchema.optional() });
export const AstBodyResponseSchema = z.object({ body: AstNodeResponseSchema.optional() });
