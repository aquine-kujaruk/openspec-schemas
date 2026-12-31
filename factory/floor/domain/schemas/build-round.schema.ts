import { z } from "zod";
import { RouteSchema } from "../../../shared/domain/schemas/route.schema.ts";
import { PhaseStandingSchema, StageCheckoutSchema } from "./stage-checkout.schema.ts";

export const BuildRoundSchema = z.object({
  // The change of its route identifies a round.
  route: RouteSchema,
  standing: z.array(PhaseStandingSchema),
  open: z.array(StageCheckoutSchema),
  /** The builders the project allows at the same time; absent when it sets none. */
  atOnce: z.number().optional(),
});

export type BuildRoundParams = z.infer<typeof BuildRoundSchema>;
