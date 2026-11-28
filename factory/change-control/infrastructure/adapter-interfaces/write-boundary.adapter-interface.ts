import { z } from "zod";
import { LineSchema } from "../../domain/schemas/line.schema.ts";
import { ProtectedAreaSchema } from "../../domain/schemas/protected-area.schema.ts";

export const WriteBoundaryRecordSchema = z.object({
  root: z.string().min(1),
  lines: z.array(LineSchema).min(1),
  protectedAreas: z.array(ProtectedAreaSchema),
});

export type WriteBoundaryRecord = z.infer<typeof WriteBoundaryRecordSchema>;

export interface WriteBoundaryAdapterInterface {
  readConfiguration(): Promise<WriteBoundaryRecord>;
  projectPath(file: string): string | null;
}
