import { z } from "zod";
import { OperationValueObject } from "../value-objects/operation.value-object.ts";

export const StageSchema = z.object({
  // The number of its heading in the plan identifies a stage within its work order.
  number: z.number(),
  title: z.string().min(1),
  proves: z.array(z.string()).default([]),
  operations: z.array(z.instanceof(OperationValueObject)),
});

export type StageParams = z.input<typeof StageSchema>;
