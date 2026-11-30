import { z } from "zod";
import { LineRootsValueObject } from "../value-objects/line-roots.value-object.ts";

export const LineSchema = z.object({
  // The product name identifies this line within its plant.
  name: z.string(),
  folder: z.string().min(1),
  process: z.string().min(1),
  roots: z.instanceof(LineRootsValueObject),
});

export type LineParams = z.infer<typeof LineSchema>;
