import { z } from "zod";
import { LineSchema } from "../../domain/schemas/line.schema.ts";
import { ProtectedAreaSchema } from "../../domain/schemas/protected-area.schema.ts";
import { RestrictedAreaSchema } from "../../domain/schemas/restricted-area.schema.ts";

export const WriteBoundaryRecordResponseSchema = z.object({
  root: z.string().min(1),
  lines: z.array(LineSchema).min(1),
  protectedAreas: z.array(ProtectedAreaSchema),
  restrictedAreas: z.array(RestrictedAreaSchema).default([]),
});

export type WriteBoundaryConfiguration = z.input<typeof WriteBoundaryRecordResponseSchema>;
export type WriteBoundaryRecordResponse = z.infer<typeof WriteBoundaryRecordResponseSchema>;

export interface WriteBoundaryAdapterInterface {
  readConfiguration(): Promise<WriteBoundaryRecordResponse>;
  projectPath(file: string): string | null;
}
