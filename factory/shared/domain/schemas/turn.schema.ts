import { z } from "zod";

/** What a run does with what others use too: those that read go together, one that writes goes alone. */
const AccessSchema = z.enum(["reading", "writing"]);
export type AccessParams = z.infer<typeof AccessSchema>;

export const TurnSchema = z.object({
  run: z.string().min(1),
  command: z.string(),
  // Absent while the run is taking its ticket.
  access: AccessSchema.optional(),
  ticket: z.number().int().positive().optional(),
});

export type TurnParams = z.infer<typeof TurnSchema>;
