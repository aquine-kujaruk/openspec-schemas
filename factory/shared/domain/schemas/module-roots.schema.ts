import { z } from "zod";

export const ModuleRootsSchema = z.object({
  acceptance: z.string().optional(),
  integration: z.string().optional(),
  unit: z.string().optional(),
  e2e: z.string().optional(),
});

export type ModuleRootsParams = z.infer<typeof ModuleRootsSchema>;
export type TestKind = keyof ModuleRootsParams;
