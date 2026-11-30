import { z } from "zod";

export const StandardIdSchema = z.string().min(1);
export type StandardIdParams = z.infer<typeof StandardIdSchema>;
