import { z } from "zod";

const ParamSchema = z.object({ name: z.string(), type: z.string().optional() });

export type ParamParams = z.infer<typeof ParamSchema>;

const ImportSchema = z.object({ names: z.array(z.string()), specifier: z.string(), resolved: z.string() });

export type ImportParams = z.infer<typeof ImportSchema>;

const ClassDeclSchema = z.object({
  name: z.string(),
  exported: z.boolean(),
  abstract: z.boolean(),
  extends: z.string().optional(),
  implements: z.array(z.string()),
});

export type ClassDeclParams = z.infer<typeof ClassDeclSchema>;
