import { z } from "zod";

export const StandingSchema = z.object({
  file: z.string(),
  origin: z.string().optional(),
  keys: z.array(z.string()).optional(),
  body: z.string(),
});

export type Standing = z.infer<typeof StandingSchema>;

export const ConsolidatedSchema = z.object({
  decisions: z.map(z.string(), StandingSchema),
  procedures: z.map(z.string(), StandingSchema),
});

export type Consolidated = z.infer<typeof ConsolidatedSchema>;
