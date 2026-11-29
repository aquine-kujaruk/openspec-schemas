import { z } from "zod";
import { LineEntity } from "../entities/line.entity.ts";

export const PlantSchema = z.object({
  // The project root identifies the plant whose work can be authorized.
  root: z.string().min(1),
  lines: z.array(z.instanceof(LineEntity)),
});

export type PlantParams = z.input<typeof PlantSchema>;
