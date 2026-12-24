import { z } from "zod";

export const ModuleRootsSchema = z.object({
  acceptance: z.string().optional(),
  integration: z.string().optional(),
  unit: z.string().optional(),
  e2e: z.string().optional(),
});

export type ModuleRootsParams = z.infer<typeof ModuleRootsSchema>;
export type TestKind = keyof ModuleRootsParams;

/** What every report of a test outside the kinds ends with. The reader may be a model that does only what the message says. */
export const OUTSIDE_THE_KINDS =
  "Do not move the file and do not rename it to pass. Say what you were trying to prove and which kind proves it (unit, acceptance, integration or end-to-end), and write that test in the place and the form of its kind. If no kind proves it, stop: have a separate agent review what took your work outside the design, and ask the person, with the evidence, only if that reason stands.";
