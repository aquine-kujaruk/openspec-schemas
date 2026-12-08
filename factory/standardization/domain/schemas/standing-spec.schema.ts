import { z } from "zod";

export const StandingSpecSchema = z.object({ path: z.string().min(1), text: z.string() });

export type StandingSpecParams = z.infer<typeof StandingSpecSchema>;
