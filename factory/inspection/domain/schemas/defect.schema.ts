import { z } from "zod";

export const DefectSchema = z.object({
  file: z.string(),
  standard: z.string().min(1),
  tool: z.string().min(1),
});

export type DefectParams = z.input<typeof DefectSchema>;
