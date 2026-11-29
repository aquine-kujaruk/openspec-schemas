import { z } from "zod";
import { LineSchema } from "../../domain/schemas/line.schema.ts";
import { ProtectedAreaSchema } from "../../domain/schemas/protected-area.schema.ts";
import { RestrictedAreaSchema } from "../../domain/schemas/restricted-area.schema.ts";

export const WriteBoundaryRecordSchema = z.object({
  root: z.string().min(1),
  lines: z.array(LineSchema).min(1),
  protectedAreas: z.array(ProtectedAreaSchema),
  restrictedAreas: z.array(RestrictedAreaSchema).default([]),
});

export type WriteBoundaryConfiguration = z.input<typeof WriteBoundaryRecordSchema>;
export type WriteBoundaryRecord = z.infer<typeof WriteBoundaryRecordSchema>;

export interface WriteBoundaryAdapterInterface {
  readConfiguration(): Promise<WriteBoundaryRecord>;
  projectPath(file: string): string | null;
}
