import { z } from "zod";

export const ModulePackageSchema = z.object({
  scope: z.string().min(1),
  module: z.string().min(1),
  product: z.string().min(1).optional(),
  toProjectRoot: z.string().min(1),
  imports: z.array(z.string()),
  // The command's own repository, whose checks run the code under construction instead of the installed release.
  workingTree: z.boolean().default(false),
});

export type ModulePackageParams = z.input<typeof ModulePackageSchema>;
