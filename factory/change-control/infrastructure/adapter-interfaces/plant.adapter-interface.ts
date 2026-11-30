import { z } from "zod";
import { LineSchema } from "../../domain/schemas/line.schema.ts";
import { ProtectedAreaSchema } from "../../domain/schemas/protected-area.schema.ts";
import { RestrictedAreaSchema } from "../../domain/schemas/restricted-area.schema.ts";

export const PlantResponseSchema = z.object({
  root: z.string().min(1),
  lines: z.array(LineSchema).min(1),
  protectedAreas: z.array(ProtectedAreaSchema),
  restrictedAreas: z.array(RestrictedAreaSchema).default([]),
});

export type PlantConfiguration = z.input<typeof PlantResponseSchema>;
export type PlantResponse = z.infer<typeof PlantResponseSchema>;

export interface PlantAdapterInterface {
  readConfiguration(): Promise<PlantResponse>;
  projectPath(file: string): string | null;
}
