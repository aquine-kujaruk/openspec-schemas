import { z } from "zod";
import { RunnerSchema } from "../../../shared/domain/schemas/configuration.schema.ts";

export const HandoffSchema = z.object({
  name: z.string().min(1),
  verdict: z.object({
    ready: z.boolean(),
    findings: z.array(z.object({ rule: z.string(), message: z.string() })),
  }),
  /** GitHub holds the change as it is here, or the change lives in the folder. */
  published: z.boolean(),
  runner: RunnerSchema,
  approvedCheckout: z.string(),
  /** The checkout the receiving session works in. */
  sessionCheckout: z.string(),
});

export type HandoffParams = z.input<typeof HandoffSchema>;
