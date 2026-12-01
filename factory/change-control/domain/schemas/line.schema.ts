import { z } from "zod";

export const LineSchema = z.object({
  // The folder identifies a line within its plant, including the default line.
  folder: z.string().min(1),
  name: z.string(),
  roots: z.array(z.string()),
  acceptance: z.string(),
  legacy: z.boolean().default(false),
});

export type LineParams = z.input<typeof LineSchema>;
