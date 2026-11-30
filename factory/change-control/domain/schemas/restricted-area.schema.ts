import { z } from "zod";

export const RestrictedAreaSchema = z.object({
  name: z.string(),
  paths: z.array(z.string()),
  guidance: z.string(),
});

export type RestrictedAreaParams = z.infer<typeof RestrictedAreaSchema>;
