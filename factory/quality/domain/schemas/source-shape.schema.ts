import { z } from "zod";

const ParamSchema = z.object({ name: z.string(), type: z.string().optional() });

export type Param = z.infer<typeof ParamSchema>;

const ImportSchema = z.object({ names: z.array(z.string()), specifier: z.string(), resolved: z.string() });

export type Import = z.infer<typeof ImportSchema>;

const ClassDeclSchema = z.object({
  name: z.string(),
  exported: z.boolean(),
  abstract: z.boolean(),
  extends: z.string().optional(),
  implements: z.array(z.string()),
});

export type ClassDecl = z.infer<typeof ClassDeclSchema>;
