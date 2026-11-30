import { z } from "zod";

export const StandardSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
});

export type StandardParams = z.infer<typeof StandardSchema>;
