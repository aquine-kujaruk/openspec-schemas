import { z } from "zod";

export const OriginSchema = z.object({ name: z.string().min(1), url: z.string().url().optional() });

export type OriginParams = z.infer<typeof OriginSchema>;
