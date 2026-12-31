import { z } from "zod";

export const ModulePackageSchema = z.object({
  scope: z.string().min(1),
  module: z.string().min(1),
  imports: z.array(z.string()),
});

export type ModulePackageParams = z.input<typeof ModulePackageSchema>;
