import { z } from "zod";
import { LineEntity } from "../entities/line.entity.ts";
import { LineRootsSchema } from "./line-roots.schema.ts";

export const PlantSchema = z.object({
  // The project root identifies the plant.
  root: z.string().min(1),
  lines: z.array(z.instanceof(LineEntity)),
});

export const PlantRecordSchema = z.object({
  // The project root identifies the plant.
  root: z.string().min(1),
  lines: z.array(z.object({
    name: z.string(),
    folder: z.string().min(1),
    process: z.string().min(1),
    roots: LineRootsSchema,
  })),
});

export type PlantParams = z.infer<typeof PlantSchema>;
export type PlantRecordParams = z.infer<typeof PlantRecordSchema>;
