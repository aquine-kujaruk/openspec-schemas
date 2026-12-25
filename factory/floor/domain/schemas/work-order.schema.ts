import { z } from "zod";
import { PlanEntity } from "../entities/plan.entity.ts";
import { FeedbackValueObject } from "../value-objects/feedback.value-object.ts";
import { DrawingRevisionValueObject } from "../value-objects/drawing-revision.value-object.ts";

export const WorkOrderSchema = z.object({
  name: z.string().min(1),
  process: z.string().min(1),
  lines: z.array(z.string()).default([]),
  plan: z.instanceof(PlanEntity),
  revisions: z.array(z.instanceof(DrawingRevisionValueObject)).default([]),
  feedback: z.array(z.instanceof(FeedbackValueObject)).default([]),
}).transform(({ plan, ...order }) => ({ ...order, currentPlan: plan }));

export type WorkOrderParams = z.input<typeof WorkOrderSchema>;
