import { z } from "zod";
import { StageEntity } from "../entities/stage.entity.ts";
import { DecisionValueObject } from "../value-objects/decision.value-object.ts";

export const PlanSchema = z.object({
  stages: z.array(z.instanceof(StageEntity)),
  decisions: z.array(z.instanceof(DecisionValueObject)).default([]),
  openQuestions: z.array(z.string()).default([]),
  releasedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export type PlanParams = z.input<typeof PlanSchema>;
