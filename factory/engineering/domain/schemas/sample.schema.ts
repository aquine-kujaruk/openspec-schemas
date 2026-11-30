import { z } from "zod";

const defectSchema = z.object({ file: z.string().min(1), standard: z.string().min(1) });
export type DefectParams = z.infer<typeof defectSchema>;

export const SampleSchema = z.object({
  standard: z.string().min(1),
  files: z.map(z.string(), z.string()),
  expected: z.array(defectSchema),
});

export type SampleParams = z.infer<typeof SampleSchema>;
