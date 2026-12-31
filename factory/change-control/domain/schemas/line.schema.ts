import { z } from "zod";
import { ModuleRootsSchema } from "../../../shared/domain/schemas/module-roots.schema.ts";

export const LineSchema = z.object({
  // The folder identifies a line within its plant, including the default line.
  folder: z.string().min(1),
  name: z.string(),
  roots: z.array(z.string()),
  acceptance: z.string(),
  legacy: z.boolean().default(false),
  // The test roots of the line's kinds, when its tests live inside its modules: only then are the kinds a closed list.
  tests: ModuleRootsSchema.optional(),
  // The paths the product does not read, as its configuration writes them.
  ignore: z.array(z.string()).optional(),
});

export type LineParams = z.input<typeof LineSchema>;
