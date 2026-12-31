import { z } from "zod";
import { CheckpointRecordEntity } from "../entities/checkpoint-record.entity.ts";
import { CheckpointRouteValueObject } from "../value-objects/checkpoint-route.value-object.ts";

/** open: how many cells of each checkpoint are open. notes: what else is to say of one. */
export const VerificationSchema = z.object({
  change: z.string(),
  route: z.instanceof(CheckpointRouteValueObject),
  records: z.array(z.instanceof(CheckpointRecordEntity)),
  open: z.record(z.string(), z.number()),
  notes: z.record(z.string(), z.string()),
});

export type VerificationParams = z.infer<typeof VerificationSchema>;
