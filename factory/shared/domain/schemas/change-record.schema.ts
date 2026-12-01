import { z } from "zod";

const ChangeSchema = z.object({
  // OpenSpec uses the change name to identify the record within its project.
  name: z.string(),
  dir: z.string(),
  schema: z.string().optional(),
  created: z.string().optional(),
  noBehaviour: z.boolean(),
  plan: z.string().optional(),
  deltaSpecs: z.array(z.string()),
  product: z.string().optional(),
  stage: z.string().optional(),
  linked: z.array(z.string()),
});

export type ChangeParams = z.infer<typeof ChangeSchema>;
