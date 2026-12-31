import { z } from "zod";

/**
 * kind: the workstream it builds, or `seams`, `phase` or `step`. product: absent in a project that declares none and for a
 * kind that builds no workstream. model: absent when it runs on the one of its session.
 */
export const BuilderTypeSchema = z.object({
  kind: z.string().min(1),
  product: z.object({ name: z.string(), root: z.string() }).optional(),
  text: z.string().min(1),
  model: z.string().optional(),
});

export type BuilderTypeParams = z.infer<typeof BuilderTypeSchema>;

const ProductBuiltSchema = z.object({
  name: z.string(),
  root: z.string(),
  workstreams: z.array(z.string()),
});

/** What a project builds: its products when it declares them, the workstreams of its only one otherwise. */
export const BuiltProjectSchema = z.object({
  declared: z.boolean(),
  products: z.array(ProductBuiltSchema),
  models: z.record(z.string(), z.string()).optional(),
});

export type BuiltProjectParams = z.infer<typeof BuiltProjectSchema>;
